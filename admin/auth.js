export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
}

export function checkOrigin(request, url) {
  if (request.headers.get('Origin') !== url.origin) throw new RequestError(403, 'Origine della richiesta non valida.');
}

export async function bodyAsJSON(request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    throw new RequestError(415, 'Formato della richiesta non valido.');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, 'Richiesta vuota.');
  const decoder = new TextDecoder();
  let body = '', bytes = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 360_000) {
      await reader.cancel();
      throw new RequestError(413, 'Richiesta troppo grande.');
    }
    body += decoder.decode(value, {stream:true});
  }
  try {
    const result = JSON.parse(body + decoder.decode());
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error();
    return result;
  } catch {
    throw new RequestError(400, 'Dati della richiesta non validi.');
  }
}
