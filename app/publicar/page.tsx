// language: TypeScript, file: app/publicar/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SkillForm } from "@/components/skill-form";
import { getSessionUser } from "@/lib/auth";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 title: "Publicar",
 description: "Compartilhe um prompt, skill, agente ou documento com a comunidade.",
};

export default async function PublishPage() {
 const user = await getSessionUser();
 if (!user) redirect("/login?next=/publicar");
 const categories = await getCategories();

 return (
  <div className="shell max-w-4xl space-y-6 py-10">
   <header>
    <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Publicar recurso</h1>
    <p className="mt-2 text-sm text-muted">
     Escreva em Markdown ou carregue um arquivo <code className="text-zinc-300">.md</code> /{" "}
     <code className="text-zinc-300">.txt</code>. Todo conteúdo é armazenado como texto e pode ser
     editado depois.
    </p>
   </header>
   <SkillForm categories={categories} mode="create" />
   <p className="text-xs text-muted">
    Conteúdo publicado é study material — prompts jailbreak e personas são tratados como texto de
    pesquisa, nunca executados automaticamente.{" "}
    <Link href="/explorar" className="text-zinc-300 hover:underline">
     ver acervo
    </Link>
   </p>
  </div>
 );
}
