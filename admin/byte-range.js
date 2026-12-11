// Cloudflare static assets and KV return streams, including for Safari's range requests.
export function withByteRange(request, response, size = Number(response.headers.get('Content-Length'))) {
  const total = size;
  const range = request.headers.get('Range');
  const ifRange = request.headers.get('If-Range');
  if (!range || (ifRange && ifRange !== response.headers.get('ETag')) ||
      response.status !== 200 || !response.body || !Number.isSafeInteger(total) || total < 1) return response;
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges','bytes');
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const valid = match && (match[1] || match[2]);
  const start = valid ? (match[1] ? Number(match[1]) : Math.max(0,total-Number(match[2]))) : total;
  const end = valid && match[1] && match[2] ? Math.min(total-1,Number(match[2])) : total-1;
  if (start > end || start >= total) {
    void response.body.cancel();
    headers.set('Content-Range','bytes */'+total);
    headers.delete('Content-Length');
    return new Response(null,{status:416,headers});
  }
  const count = end-start+1;
  const reader = response.body.getReader();
  let skip = start, left = count;
  const body = new ReadableStream({
    async pull(controller) {
      // The pending read needs a chunk even when the range starts past several source chunks.
      for (;;) {
        const {value,done} = await reader.read();
        if (done) return controller.close();
        if (skip >= value.byteLength) {
          skip -= value.byteLength;
          continue;
        }
        const bytes = value.subarray(skip,skip+left);
        skip = 0;
        controller.enqueue(bytes);
        left -= bytes.byteLength;
        if (!left) {
          controller.close();
          void reader.cancel().catch(() => {});
        }
        return;
      }
    },
    cancel(reason) { return reader.cancel(reason); },
  });
  headers.set('Content-Range',`bytes ${start}-${end}/${total}`);
  headers.set('Content-Length',String(count));
  const stream = new FixedLengthStream(count);
  void body.pipeTo(stream.writable).catch(() => {});
  return new Response(stream.readable,{status:206,headers});
}
