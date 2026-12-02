export type JsonBodyResult =
  | { ok: true; data: Record<string, any> }
  | { ok: false; status: 400 | 413 | 415; error: string };

/**
 * Read a bounded JSON request body using Web Streams (Node and Workers compatible).
 * The stream is capped even when Content-Length is missing or incorrect.
 */
export async function readJsonBody(request: Request, maxBytes = 16 * 1024): Promise<JsonBodyResult> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return { ok: false, status: 415, error: "نوع درخواست معتبر نیست؛ اطلاعات باید به‌صورت JSON ارسال شوند." };
  }

  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader !== null) {
    const length = Number(lengthHeader);
    if (Number.isFinite(length) && length > maxBytes) {
      return { ok: false, status: 413, error: "حجم اطلاعات ارسالی بیش از حد مجاز است." };
    }
  }

  if (!request.body) return { ok: false, status: 400, error: "بدنه درخواست خالی است." };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, error: "حجم اطلاعات ارسالی بیش از حد مجاز است." };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: "خواندن اطلاعات درخواست ناموفق بود." };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: "ساختار اطلاعات ارسالی معتبر نیست." };
    }
    return { ok: true, data: parsed as Record<string, any> };
  } catch {
    return { ok: false, status: 400, error: "ساختار JSON ارسالی معتبر نیست." };
  }
}
