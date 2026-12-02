// language: TypeScript, file: app/api/skills/[slug]/favorite/route.ts, target: Next.js 15 Route Handler
// *Favorite toggle is idempotent per user and returns the resulting state.*

import { requireUser } from "@/lib/auth";
import { apiError, jsonOk, notFound } from "@/lib/http";
import { getSkillBySlug, toggleFavorite } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await requireUser();
    const skill = await getSkillBySlug(slug, user.id);
    if (!skill) throw notFound("Publicação não encontrada.");
    const favorite = await toggleFavorite(user.id, Number(skill.id));
    return jsonOk({ favorite });
  } catch (error) {
    return apiError(error);
  }
}
