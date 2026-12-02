// language: TypeScript, file: app/api/admin/moderation/[id]/route.ts, target: Next.js 15 Route Handler
// *Approve/reject writes the status and the audit log in one transaction (see lib/queries).*

import { requireAdmin } from "@/lib/auth";
import { apiError, badRequest, jsonOk, noStore, readJson } from "@/lib/http";
import { setModerationStatus } from "@/lib/queries";
import { moderationSchema } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) throw badRequest("Publicação inválida.");

    const { action, reason } = moderationSchema.parse(await readJson(request));
    await setModerationStatus(numeric, admin.id, action === "approve" ? "approved" : "rejected", reason);
    return noStore(jsonOk({ ok: true, status: action === "approve" ? "approved" : "rejected" }));
  } catch (error) {
    return apiError(error);
  }
}
