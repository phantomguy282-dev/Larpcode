// language: TypeScript, file: app/s/[slug]/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Eye, Heart, Pencil, Tag, Clock, ShieldAlert } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CopyDownloadActions } from "@/components/copy-download-actions";
import { DeleteSkillButton } from "@/components/delete-skill-button";
import { FavoriteButton } from "@/components/favorite-button";
import { MarkdownViewer } from "@/components/markdown-viewer";
import { SkillCard } from "@/components/skill-card";
import { ViewTracker } from "@/components/view-tracker";
import { getSessionUser } from "@/lib/auth";
import { configStatus } from "@/lib/env";
import { SetupNotice } from "@/components/setup-notice";
import { getFilesBySkill, getRelatedSkills, getSkillBySlug } from "@/lib/queries";
import { formatBytes, formatNumber, relativeTime, splitTags } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Context): Promise<Metadata> {
 const { slug } = await params;
 if (!configStatus().ready) return { title: "Recurso" };
 const skill = await getSkillBySlug(slug);
 return {
  title: skill?.title ?? "Recurso",
  description: skill?.summary || "Prompt, skill ou documento publicado no larpcode.",
 };
}

export default async function SkillPage({ params }: Context) {
 const config = configStatus();
 if (!config.ready) return <SetupNotice status={config} />;
 const { slug } = await params;
 const user = await getSessionUser();
 const isAdmin = user?.role === "admin";
 const skill = await getSkillBySlug(slug, user?.id ?? 0, Boolean(isAdmin));
 if (!skill) notFound();

 const [files, related] = await Promise.all([
  getFilesBySkill(Number(skill.id)),
  getRelatedSkills(Number(skill.id), skill.category_id, 4),
 ]);

 const owner = Boolean(user && (user.id === skill.author_id || user.role === "admin"));
 const awaitingReview = skill.status !== "approved";
 const tags = splitTags(skill.tags);
 const fileName = skill.file_name || `${skill.slug}.md`;

 return (
  <div className="shell grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_260px]">
   <ViewTracker slug={skill.slug} />

   <article className="min-w-0 space-y-6">
    <header className="space-y-4">
     <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {skill.category_slug ? (
       <Link href={`/explorar?category=${skill.category_slug}`} className="badge hover:text-zinc-300">
        {skill.category_name}
       </Link>
      ) : null}
      <span className="badge">{skill.kind}</span>
      <span>por{" "}</span>
      <Link
       href={`/u/${skill.author_username}`}
       className="inline-flex items-center gap-1.5 text-zinc-300 hover:underline"
      >
       <Avatar src={skill.author_avatar_url} name={skill.author_name} size="xs" />
       @{skill.author_username}
      </Link>
      <span>· {relativeTime(skill.created_at)}</span>
     </div>

     {awaitingReview && owner ? (
      <div
       className={
        skill.status === "rejected"
         ? "flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-200"
         : "flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3 text-sm text-amber-200"
       }
       role="status"
      >
       {skill.status === "rejected" ? <ShieldAlert size={16} className="mt-0.5 shrink-0" /> : <Clock size={16} className="mt-0.5 shrink-0" />}
       <div className="space-y-1">
        <p className="font-medium">
         {skill.status === "rejected"
          ? "Publicação rejeitada pela moderação"
          : "Publicação em revisão"}
        </p>
        <p className="text-xs opacity-90">
         {skill.status === "rejected"
          ? skill.rejection_reason
           ? `Motivo: ${skill.rejection_reason}`
           : "Ajuste o conteúdo e edite a publicação para reenviar à revisão."
          : "Só você e a administração vêem esta página enquanto ela não for aprovada."}
        </p>
       </div>
      </div>
     ) : null}

     <h1 className="text-balance text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
      {skill.title}
     </h1>
     {skill.summary ? <p className="text-base leading-relaxed text-muted">{skill.summary}</p> : null}

     <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
      <span className="flex items-center gap-1.5"><Eye size={13} /> {formatNumber(Number(skill.views_count))} views</span>
      <span className="flex items-center gap-1.5"><Heart size={13} /> {formatNumber(Number(skill.favorites_count))} favoritos</span>
      {tags.length ? (
       <span className="flex flex-wrap items-center gap-1.5">
        <Tag size={13} />
        {tags.map((tag) => (
         <Link key={tag} href={`/explorar?tag=${encodeURIComponent(tag)}`} className="hover:text-zinc-300">
          #{tag}
         </Link>
        ))}
       </span>
      ) : null}
     </div>
    </header>

    <section className="panel overflow-hidden">
     <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
      <span className="font-mono text-xs text-zinc-500">{fileName}</span>
      <CopyDownloadActions content={skill.content} fileName={fileName} title={skill.title} />
     </div>
     <div className="p-5 sm:p-7">
      <MarkdownViewer content={skill.content} />
     </div>
    </section>

    {files.length ? (
     <section className="space-y-3">
      <h2 className="text-lg font-semibold text-zinc-100">Arquivos anexados</h2>
      <ul className="panel divide-y divide-white/[0.06]">
       {files.map((file) => (
        <li key={file.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
         <span className="min-w-0 truncate text-zinc-200">{file.file_name}</span>
         <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
          {formatBytes(Number(file.size_bytes))}
          <a href={`/api/files/${file.id}`} className="btn" download>
           <Download size={13} /> baixar
          </a>
         </span>
        </li>
       ))}
      </ul>
     </section>
    ) : null}

    {related.length ? (
     <section className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-100">Relacionados</h2>
      <div className="grid gap-4 sm:grid-cols-2">
       {related.map((item) => (
        <SkillCard key={item.id} skill={item} />
       ))}
      </div>
     </section>
    ) : null}
   </article>

   <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
    <div className="panel space-y-3 p-5">
     <FavoriteButton
      slug={skill.slug}
      initial={Boolean(skill.is_favorite)}
      authenticated={Boolean(user)}
      count={Number(skill.favorites_count)}
     />
     {owner ? (
      <div className="grid gap-2">
       <Link href={`/s/${skill.slug}/editar`} className="btn">
        <Pencil size={13} /> editar
       </Link>
       <DeleteSkillButton slug={skill.slug} />
      </div>
     ) : null}
    </div>
    <div className="panel space-y-2 p-5 text-xs text-muted">
     <p className="font-semibold text-zinc-300">Sobre este recurso</p>
     <p>Publicado {relativeTime(skill.created_at)} · atualizado {relativeTime(skill.updated_at ?? skill.created_at)}</p>
     <p>
      Conteúdo de estudo. Prompts e personas são renderizados como texto sanitizado — nunca
      executados pela plataforma.
     </p>
    </div>
   </aside>
  </div>
 );
}
