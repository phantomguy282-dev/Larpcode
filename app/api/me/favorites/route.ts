// language: TypeScript, file: app/api/me/favorites/route.ts, target: Next.js 15

import { requireUser } from "@/lib/auth";
import { apiError, jsonOk } from "@/lib/http";
import { listFavoriteSkills, normalizeSearch } from "@/lib/queries";
import { searchSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const filters = searchSchema.parse(Object.fromEntries(url.searchParams.entries()));
    const result = await listFavoriteSkills(user.id, normalizeSearch(filters));
    return jsonOk(result);
  } catch (error) {
    return apiError(error);
  }
}
