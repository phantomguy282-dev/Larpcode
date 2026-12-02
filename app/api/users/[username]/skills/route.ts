// language: TypeScript, file: app/api/users/[username]/skills/route.ts, target: Next.js 15

import { apiError, jsonOk, notFound } from "@/lib/http";
import { findUserByUsername, listSkillsByUser } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ username: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { username } = await params;
    const user = await findUserByUsername(username.toLowerCase());
    if (!user) throw notFound("Perfil não encontrado.");
    return jsonOk({ skills: await listSkillsByUser(Number(user.id), 48) });
  } catch (error) {
    return apiError(error);
  }
}
