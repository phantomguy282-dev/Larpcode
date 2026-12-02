// language: TypeScript, file: app/admin/layout.tsx, target: Next.js 15
// *The admin area is never indexed and never cached; the page itself enforces the role.*

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="shell py-10">{children}</div>;
}
