// language: TypeScript, file: app/api/skills/[slug]/files/route.ts, target: Next.js 15
// *Owner-only text upload; the file lives in SQL and never touches the filesystem.*

import { requireUser } from "@/lib/auth";
import { apiError, badRequest, jsonOk, notFound } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { attachFile, getSkillBySlug } from "@/lib/queries";
import { readTextUpload } from "@/lib/upload";

export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await requireUser();
    await enforceRateLimit(`upload:${user.id}`, 30, 60 * 60 * 1000);
    const skill = await getSkillBySlug(slug, user.id);
    if (!skill) throw notFound("Publicação não encontrada.");
    if (Number(skill.author_id) !== user.id && user.role !== "admin") {
      throw badRequest("Você não tem permissão para anexar arquivos aqui.");
    }
    const upload = await readTextUpload(request);
    await attachFile(Number(skill.id), user.id, upload.fileName, upload.mimeType, upload.content);
    return jsonOk({ fileName: upload.fileName, mimeType: upload.mimeType }, 201);
  } catch (error) {
    return apiError(error);
  }
}
