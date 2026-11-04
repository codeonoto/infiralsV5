/** Bound bytes while reading, including requests without a Content-Length header. */
export class RequestBodyError extends Error {
  constructor(status = 413) { super('INVALID_REQUEST_BODY'); this.status = status; }
}

export async function readRequestBytes(request, limit) {
  if (!Number.isSafeInteger(limit) || limit < 0) throw new TypeError('INVALID_BODY_LIMIT');
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) {
    await request.body?.cancel().catch(() => {});
    throw new RequestBodyError();
  }
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        throw new RequestBodyError();
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

export async function readRequestText(request, limit) {
  const bytes = await readRequestBytes(request, limit);
  try { return new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
  catch { throw new RequestBodyError(400); }
}
