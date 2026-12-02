// language: TypeScript, file: app/api/admin/moderation/route.ts, target: Next.js 15 Route Handler
// *Queue for the review team: oldest first, plus live counts for the header badges.*

import { requireAdmin } from "@/lib/auth";
import { apiError, jsonOk, noStore } from "@/lib/http";
import { getModerationCounts, getPendingSkills } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const [queue, counts] = await Promise.all([getPendingSkills(60), getModerationCounts()]);
    return noStore(jsonOk({ queue, counts }));
  } catch (error) {
    return apiError(error);
  }
}
