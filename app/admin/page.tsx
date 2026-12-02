// language: TypeScript, file: app/admin/page.tsx, target: Next.js 15
// *Server-side gate: the role is checked before a single byte of admin data is read.*
// *A signed-in non-admin gets bounced home; an anonymous visitor is sent to the login with a return path.*

import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/admin-console";
import { SetupNotice } from "@/components/setup-notice";
import { AuthError, requireAdmin } from "@/lib/auth";
import { configStatus } from "@/lib/env";
import { getAdminOverview } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const config = configStatus();
  if (!config.ready) return <SetupNotice status={config} />;

  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(error.status === 403 ? "/" : "/login?next=/admin");
    }
    throw error;
  }

  const overview = await getAdminOverview();

  return (
    <AdminConsole
      initial={overview}
      admin={{ username: admin.username, displayName: admin.displayName, avatarUrl: admin.avatarUrl }}
    />
  );
}
