// language: TypeScript, file: app/api/profile/route.ts, target: Next.js 15 Route Handler
// *Profile updates require a session; only whitelisted fields are persisted.*

import { requireUser } from "@/lib/auth";
import { apiError, badRequest, jsonOk, noStore, readJson } from "@/lib/http";
import { getProfileByUser, updateProfile } from "@/lib/queries";
import { profileSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const profile = await getProfileByUser(user.id);
    if (!profile) throw badRequest("Perfil não encontrado.");
    return noStore(jsonOk({ profile }));
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const input = profileSchema.parse(await readJson(request));
    await updateProfile(user.id, input);
    const profile = await getProfileByUser(user.id);
    return jsonOk({ profile });
  } catch (error) {
    return apiError(error);
  }
}
