// language: TypeScript, file: app/s/[slug]/editar/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SkillForm } from "@/components/skill-form";
import { getSessionUser } from "@/lib/auth";
import { getCategories, getSkillBySlug } from "@/lib/queries";
import { splitTags } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 title: "Editar publicação",
 description: "Edite o título, conteúdo e metadados da sua publicação.",
};

type Context = { params: Promise<{ slug: string }> };

export default async function EditSkillPage({ params }: Context) {
 const { slug } = await params;
 const user = await getSessionUser();
 if (!user) redirect(`/login?next=/s/${slug}/editar`);

 const [skill, categories] = await Promise.all([
  getSkillBySlug(slug, user.id),
  getCategories(),
 ]);
 if (!skill) notFound();
 if (skill.author_id !== user.id && user.role !== "admin") notFound();

 return (
  <div className="shell max-w-4xl space-y-6 py-10">
   <header className="flex flex-wrap items-end justify-between gap-3">
    <div>
     <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Editar publicação</h1>
     <p className="mt-2 text-sm text-muted">Altere os campos e salve para atualizar o recurso.</p>
    </div>
    <Link href={`/s/${skill.slug}`} className="text-sm text-zinc-400 hover:text-zinc-300">
     ver publicação
    </Link>
   </header>

   <SkillForm
    categories={categories}
    mode="edit"
    slug={skill.slug}
    initial={{
     title: skill.title,
     summary: skill.summary,
     content: skill.content,
     kind: skill.kind,
     categoryId: skill.category_id,
     tags: splitTags(skill.tags),
     fileName: skill.file_name,
     fileSize: Number(skill.file_size),
    }}
   />
  </div>
 );
}
