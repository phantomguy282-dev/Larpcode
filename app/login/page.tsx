// language: TypeScript, file: app/login/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre na sua conta larpcode para publicar e favoritar recursos.",
};

type Props = { searchParams: Promise<{ next?: string | string[] }> };

/** Only same-site absolute paths are allowed as a post-login destination. */
function safeNext(raw: string | string[] | undefined): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//")) return undefined;
  return value;
}

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNext(params.next);

  const user = await getSessionUser();
  if (user) redirect(next ?? (user.role === "admin" ? "/admin" : "/explorar"));

  return (
    <div className="shell flex flex-col items-center gap-6 py-16">
      <AuthForm mode="login" next={next} />
    </div>
  );
}
