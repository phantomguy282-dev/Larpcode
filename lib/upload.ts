// language: TypeScript, file: lib/upload.ts, target: Next.js 15 Route Handlers
// *Accepts multipart File uploads or JSON text; only .md/.markdown/.txt ever reach SQL.*

import { badRequest } from "@/lib/http";
import { safeFileName } from "@/lib/utils";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES, uploadSchema } from "@/lib/validation";

export interface UploadedText {
  fileName: string;
  mimeType: string;
  content: string;
}

export async function readTextUpload(request: Request): Promise<UploadedText> {
  const contentType = request.headers.get("content-type") ?? "";
  let fileName = "";
  let content = "";

  if (contentType.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw badRequest("Não foi possível ler o formulário enviado.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Envie o arquivo no campo `file`.");
    fileName = file.name;
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength > MAX_UPLOAD_BYTES) {
      throw badRequest("Arquivo acima do limite de 2 MB.");
    }
    content = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw badRequest("Corpo da requisição inválido.");
    }
    const parsed = uploadSchema.parse(body);
    fileName = parsed.fileName;
    content = parsed.content;
  }

  const safe = safeFileName(fileName);
  const extension = safe.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw badRequest("Formato não aceito. Use .md, .markdown ou .txt.");
  }
  content = content.replace(/^\uFEFF/, "");
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes > MAX_UPLOAD_BYTES) throw badRequest("Arquivo acima do limite de 2 MB.");
  if (!content.trim()) throw badRequest("Arquivo vazio.");

  return {
    fileName: safe,
    mimeType: extension === "md" || extension === "markdown" ? "text/markdown" : "text/plain",
    content,
  };
}
