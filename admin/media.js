import {RequestError, json} from './auth.js';
import {withByteRange} from './byte-range.js';

const formats = {
  'image/jpeg': {extension:'jpg', check: bytes => bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255},
  'image/png': {extension:'png', check: bytes => bytes[0] === 137 && code(bytes,1,7) === 'PNG\r\n\x1a\n'},
  'image/webp': {extension:'webp', check: bytes => code(bytes,0,4) === 'RIFF' && code(bytes,8,4) === 'WEBP'},
  'video/mp4': {extension:'mp4', check: bytes => code(bytes,4,4) === 'ftyp'},
};
const code = (bytes, start, size) => String.fromCharCode(...bytes.slice(start, start + size));
export const uploadPattern = /^\/uploads\/[\da-f-]{36}\.(?:jpg|png|webp|mp4)$/;

export async function uploadMedia(request, env) {
  const type = request.headers.get('Content-Type');
  const format = Object.hasOwn(formats, type) ? formats[type] : null;
  if (!format) throw new RequestError(415, 'Carica JPG, PNG, WebP o video MP4.');
  const length = Number(request.headers.get('Content-Length'));
  const maxBytes = type === 'video/mp4' ? 25 * 1024 * 1024 : 12 * 1024 * 1024;
  if (!Number.isSafeInteger(length) || length <= 0 || length > maxBytes || !request.body) {
    throw new RequestError(413, type === 'video/mp4' ? 'Il video può pesare fino a 25 MiB.' : 'La foto può pesare fino a 12 MiB.');
  }

  const reader = request.body.getReader();
  let prefix = new Uint8Array(0);
  while (prefix.byteLength < 12) {
    const {value, done} = await reader.read();
    if (done) break;
    const merged = new Uint8Array(prefix.byteLength + value.byteLength);
    merged.set(prefix);
    merged.set(value, prefix.byteLength);
    prefix = merged;
  }
  if (!format.check(prefix)) {
    await reader.cancel();
    throw new RequestError(415, 'Il file non corrisponde al formato selezionato.');
  }
  const verified = new ReadableStream({
    start(controller) { controller.enqueue(prefix); },
    async pull(controller) {
      const {value, done} = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) { return reader.cancel(reason); },
  });
  const stream = new FixedLengthStream(length);
  const key = crypto.randomUUID() + '.' + format.extension;
  await Promise.all([
    verified.pipeTo(stream.writable),
    env.MEDIA.put(key, stream.readable),
  ]);
  await env.DB.prepare('INSERT INTO uploaded_media VALUES (?, ?, ?)').bind(key,length,type).run();
  return json({src:'/uploads/' + key}, 201);
}

export async function serveMedia(request, env, pathname, preview = false) {
  if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405});
  if (!uploadPattern.test(pathname)) return new Response(null, {status:404});
  const key = pathname.slice('/uploads/'.length);
  const metadata = await env.DB.prepare('SELECT bytes, mime FROM uploaded_media WHERE key = ?').bind(key).first();
  if (!metadata) return new Response(null, {status:404});
  const headers = new Headers({
    'Cache-Control':preview ? 'no-store' : 'public, max-age=31536000, immutable',
    'Accept-Ranges':'bytes',
    ETag:'"'+key+'"',
    'Content-Type':metadata.mime,
    'Content-Length':String(metadata.bytes),
    'X-Content-Type-Options':'nosniff',
  });
  if (request.headers.get('If-None-Match') === headers.get('ETag')) {
    headers.delete('Content-Length');
    return new Response(null,{status:304,headers});
  }
  if (request.method === 'HEAD') return new Response(null, {headers});
  const body = await env.MEDIA.get(key,'stream');
  if (!body) return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  return withByteRange(request,new Response(body,{headers}));
}
