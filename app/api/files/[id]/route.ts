// language: TypeScript, file: app/api/files/[id]/route.ts, target: Next.js 15
// *Serves stored text as an attachment with a safe, ASCII-only filename.*

import { apiError, notFound } from "@/lib/http";
import { getFileById } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const fileId = Number(id);
    if (!Number.isInteger(fileId) || fileId <= 0) throw notFound("Arquivo não encontrado.");
    const file = await getFileById(fileId);
    if (!file) throw notFound("Arquivo não encontrado.");
    const asciiName = file.file_name.replace(/[^\w.\-]/g, "_") || "arquivo.txt";
    return new Response(file.content, {
      headers: {
        "Content-Type": `${file.mime_type || "text/plain"}; charset=utf-8`,
        "Content-Disposition": `attachment; filename="${asciiName}"`,
        "Content-Length": String(Buffer.byteLength(file.content, "utf8")),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
