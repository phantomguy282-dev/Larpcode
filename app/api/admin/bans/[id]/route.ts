// language: TypeScript, file: app/api/admin/bans/[id]/route.ts, target: Next.js 15 Route Handler
// *Editing a ban keeps the row (audit); "active: false" expires it instead of deleting.*

import { requireAdmin } from "@/lib/auth";
import { apiError, badRequest, jsonOk, noStore, readJson } from "@/lib/http";
import { deleteIpBan, listIpBans, updateIpBan } from "@/lib/queries";
import { banUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function toMysqlDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) throw badRequest("Banimento inválido.");

    const input = banUpdateSchema.parse(await readJson(request));
    await updateIpBan(numeric, {
      reason: input.reason,
      expiresAt: input.expiresAt === undefined ? undefined : toMysqlDateTime(input.expiresAt),
      active: input.active,
    });

    const bans = await listIpBans();
    return noStore(jsonOk({ ok: true, bans }));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) throw badRequest("Banimento inválido.");

    await deleteIpBan(numeric);
    const bans = await listIpBans();
    return noStore(jsonOk({ ok: true, bans }));
  } catch (error) {
    return apiError(error);
  }
}
