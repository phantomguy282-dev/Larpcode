// language: TypeScript, file: app/api/skills/route.ts, target: Next.js 15 Route Handler
// *Listing is public and parameterized; publishing requires a session and a rate-limit slot.*

import { requireUser } from "@/lib/auth";
import { apiError, jsonOk, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createSkill, listSkills } from "@/lib/queries";
import { normalizeSearch } from "@/lib/queries";
import { searchSchema, skillSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const filters = searchSchema.parse(
      Object.fromEntries(url.searchParams.entries()),
    );
    const result = await listSkills(normalizeSearch(filters));
    return jsonOk(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    await enforceRateLimit(`publish:${user.id}`, 12, 60 * 60 * 1000);
    const input = skillSchema.parse(await readJson(request));
    const created = await createSkill(user, input);
    return jsonOk(created, 201);
  } catch (error) {
    return apiError(error);
  }
}
