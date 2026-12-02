// language: TypeScript, file: app/registrar/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 title: "Criar conta",
 description: "Junte-se à comunidade larpcode e publique seus recursos de IA.",
};

export default async function RegisterPage() {
 const user = await getSessionUser();
 if (user) redirect("/explorar");

 return (
  <div className="shell flex flex-col items-center gap-6 py-16">
   <AuthForm mode="register" />
   <p className="text-sm text-muted">
    Já tem conta?{" "}
    <Link href="/login" className="text-zinc-300 hover:underline">
     entrar
    </Link>
   </p>
  </div>
 );
}
