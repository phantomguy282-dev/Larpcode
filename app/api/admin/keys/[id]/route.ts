// language: TypeScript, file: app/api/admin/keys/[id]/route.ts, target: Next.js 15 Route Handler
// *Revoking is a soft delete: the row stays for audit, the hash stops matching.*

import { requireAdmin } from "@/lib/auth";
import { apiError, badRequest, jsonOk, noStore } from "@/lib/http";
import { revokeAdminKey } from "@/lib/queries";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Context) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) throw badRequest("Key inválida.");
    await revokeAdminKey(numeric);
    return noStore(jsonOk({ ok: true }));
  } catch (error) {
    return apiError(error);
  }
}
