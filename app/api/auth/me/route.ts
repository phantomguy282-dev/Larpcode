// language: TypeScript, file: app/api/auth/me/route.ts, target: Next.js 15 Route Handler
// *Returns the current session user or null — never throws for anonymous visitors.*

import { getSessionUser } from "@/lib/auth";
import { apiError, jsonOk } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    return jsonOk({ user });
  } catch (error) {
    return apiError(error);
  }
}
