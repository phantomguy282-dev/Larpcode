// language: TypeScript, file: app/api/admin/bans/route.ts, target: Next.js 15 Route Handler
// *Bans are keyed by the salted sha256 of the IP; a 64-hex value typed by the operator is
//  treated as an already-hashed address so existing hashes can be re-banned from the log.*

import { hashIpAddress, requireAdmin } from "@/lib/auth";
import { apiError, jsonOk, noStore, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createIpBan, listIpBans } from "@/lib/queries";
import { banSchema } from "@/lib/validation";

export const runtime = "nodejs";

const HASH_PATTERN = /^[a-f0-9]{64}$/i;

/** MySQL 5.5 DATETIME has no timezone: store the UTC wall clock, matching the pool's "Z". */
function toMysqlDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function GET() {
  try {
    await requireAdmin();
    const bans = await listIpBans();
    return noStore(jsonOk({ bans }));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    await enforceRateLimit(`admin-ban:${admin.id}`, 30, 60 * 60 * 1000);

    const { ip, reason, expiresAt } = banSchema.parse(await readJson(request));
    const ipHash = HASH_PATTERN.test(ip) ? ip.toLowerCase() : hashIpAddress(ip);

    const id = await createIpBan(ipHash, reason, toMysqlDateTime(expiresAt), admin.id);
    const bans = await listIpBans();
    return noStore(jsonOk({ ok: true, id, bans }, 201));
  } catch (error) {
    return apiError(error);
  }
}
