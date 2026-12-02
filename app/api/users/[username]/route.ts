// language: TypeScript, file: app/api/users/[username]/route.ts, target: Next.js 15
// *Public profiles expose no e-mail and no private fields.*

import { apiError, jsonOk, notFound } from "@/lib/http";
import { getPublicProfile } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ username: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { username } = await params;
    const profile = await getPublicProfile(username.toLowerCase());
    if (!profile) throw notFound("Perfil não encontrado.");
    const { email: _email, ...publicFields } = profile;
    return jsonOk({ profile: publicFields });
  } catch (error) {
    return apiError(error);
  }
}
