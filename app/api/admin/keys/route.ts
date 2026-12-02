// language: TypeScript, file: app/api/admin/keys/route.ts, target: Next.js 15 Route Handler
// *Admin keys are generated here; the clear-text value is returned exactly once and never stored.*

import { requireAdmin } from "@/lib/auth";
import { apiError, jsonOk, noStore, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createAdminKey, listAdminKeys } from "@/lib/queries";
import { adminKeySchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const keys = await listAdminKeys();
    return noStore(jsonOk({ keys }));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    await enforceRateLimit(`admin-key:${admin.id}`, 10, 60 * 60 * 1000);
    const { label } = adminKeySchema.parse(await readJson(request));
    const created = await createAdminKey(label, admin.id);
    // O texto claro aparece uma única vez; o banco guarda apenas o sha256.
    return noStore(jsonOk({ ok: true, key: created.key, record: { id: created.id, label: created.label } }, 201));
  } catch (error) {
    return apiError(error);
  }
}
