// language: TypeScript, file: app/api/auth/logout/route.ts, target: Next.js 15 Route Handler
// *Revokes the server session and clears the httpOnly cookie.*

import { destroySession } from "@/lib/auth";
import { apiError, jsonOk } from "@/lib/http";

export const runtime = "nodejs";

export async function POST() {
  try {
    await destroySession();
    return jsonOk({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
