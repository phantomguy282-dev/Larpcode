// language: TypeScript, file: app/api/skills/[slug]/view/route.ts, target: Next.js 15 Route Handler
// *Counts one view per IP hash per hour; the hash never stores a raw address.*

import { clientIpHash, getSessionUser } from "@/lib/auth";
import { apiError, jsonOk, notFound } from "@/lib/http";
import { getSkillBySlug, recordView } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const user = await getSessionUser();
    const skill = await getSkillBySlug(slug, user?.id ?? 0);
    if (!skill) throw notFound("Publicação não encontrada.");
    const ipHash = await clientIpHash();
    const counted = await recordView(Number(skill.id), user?.id ?? null, ipHash);
    return jsonOk({ counted });
  } catch (error) {
    return apiError(error);
  }
}
