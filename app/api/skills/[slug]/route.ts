// language: TypeScript, file: app/api/skills/[slug]/route.ts, target: Next.js 15 Route Handler
// *Read is public; edit and delete are owner-only and authorized against the session.*

import { getSessionUser, requireUser } from "@/lib/auth";
import { apiError, jsonOk, notFound, readJson } from "@/lib/http";
import {
  deleteSkill,
  getSkillBySlug,
  updateSkill,
} from "@/lib/queries";
import { skillUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await getSessionUser();
    const skill = await getSkillBySlug(slug, user?.id ?? 0, user?.role === "admin");
    if (!skill) throw notFound("Publicação não encontrada.");
    return jsonOk({ skill });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await requireUser();
    const skill = await getSkillBySlug(slug, user.id);
    if (!skill) throw notFound("Publicação não encontrada.");
    if (skill.author_id !== user.id && user.role !== "admin") {
      throw new Error("Você não tem permissão para editar esta publicação.") as Error & { status: number };
    }
    const input = skillUpdateSchema.parse(await readJson(request));
    await updateSkill(Number(skill.id), input);
    return jsonOk({ ok: true });
  } catch (error) {
    const candidate = error as Error & { status?: number };
    if (candidate instanceof Error && candidate.message.includes("permissão")) candidate.status = 403;
    return apiError(candidate);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await requireUser();
    const skill = await getSkillBySlug(slug, user.id);
    if (!skill) throw notFound("Publicação não encontrada.");
    if (skill.author_id !== user.id && user.role !== "admin") {
      const error = new Error("Você não tem permissão para excluir esta publicação.") as Error & { status: number };
      error.status = 403;
      throw error;
    }
    await deleteSkill(Number(skill.id));
    return jsonOk({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
