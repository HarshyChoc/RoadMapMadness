export class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw new RequestError("Content-Type must be application/json.", 415);
  }
  const declaredLength = Number(req.headers.get("content-length"));
  if (declaredLength > maxBytes) throw new RequestError("Request body is too large.", 413);
  if (!req.body) throw new RequestError("Invalid JSON body.", 400);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new RequestError("Request body is too large.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new RequestError("Invalid JSON body.", 400); }
}
