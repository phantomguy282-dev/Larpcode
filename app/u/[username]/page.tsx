// language: TypeScript, file: app/u/[username]/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe2, Github, MapPin, CalendarDays, Pencil } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { SkillList } from "@/components/skill-list";
import { SetupNotice } from "@/components/setup-notice";
import { getSessionUser } from "@/lib/auth";
import { configStatus } from "@/lib/env";
import { getPublicProfile, listSkillsByUser } from "@/lib/queries";
import { accentHex, formatNumber, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Context): Promise<Metadata> {
 const { username } = await params;
 if (!configStatus().ready) return { title: "Perfil" };
 const profile = await getPublicProfile(username);
 return {
  title: profile ? `@${profile.username}` : "Perfil",
  description: profile?.bio || `Perfil de @${username} no larpcode.`,
 };
}

export default async function ProfilePage({ params }: Context) {
 const config = configStatus();
 if (!config.ready) return <SetupNotice status={config} />;
 const { username } = await params;
 const profile = await getPublicProfile(username);
 if (!profile) notFound();

 const viewer = await getSessionUser();
 const isOwner = Boolean(viewer && viewer.id === profile.user_id);
 const canModerate = Boolean(viewer && viewer.role === "admin");
 // Pending/rejected posts stay visible to their author and to admins, never to the public.
 const skills = await listSkillsByUser(profile.user_id, 48, isOwner || canModerate);

 return (
  <div className="shell space-y-8 py-10">
   <header className="panel relative overflow-hidden p-6 sm:p-8">
    <div
     className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-20 blur-3xl"
     style={{ background: accentHex(profile.accent) }}
     aria-hidden
    />
    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
     <div className="flex min-w-0 gap-4 sm:gap-5">
      <Avatar
       src={profile.avatar_url}
       name={profile.display_name || profile.username}
       size="xl"
       className="mt-1 hidden sm:inline-flex"
      />
      <div className="min-w-0">
       <div className="flex items-center gap-3">
        <Avatar
         src={profile.avatar_url}
         name={profile.display_name || profile.username}
         size="md"
         className="sm:hidden"
        />
        <p className="font-mono text-xs text-zinc-300">@{profile.username}</p>
       </div>
       <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-50">
        {profile.display_name || profile.username}
       </h1>
       {profile.bio ? (
        <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
         {profile.bio}
        </p>
       ) : (
        <p className="mt-3 text-sm italic text-muted/60">sem biografia</p>
       )}
       <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
        {profile.location ? (
         <span className="flex items-center gap-1.5">
          <MapPin size={13} /> {profile.location}
         </span>
        ) : null}
        {profile.website ? (
         <a
          href={profile.website}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex items-center gap-1.5 hover:text-zinc-300"
         >
          <Globe2 size={13} /> site
         </a>
        ) : null}
        {profile.github ? (
         <a
          href={profile.github}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex items-center gap-1.5 hover:text-zinc-300"
         >
          <Github size={13} /> github
         </a>
        ) : null}
        <span className="flex items-center gap-1.5">
         <CalendarDays size={13} /> desde {relativeTime(profile.joined)}
        </span>
       </div>
      </div>
     </div>

     <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
      {isOwner || canModerate ? (
       <Link href={`/u/${profile.username}/editar`} className="btn">
        <Pencil size={13} /> editar perfil
       </Link>
      ) : null}
      <dl className="grid grid-cols-3 gap-3">
       {[
        { label: "recursos", value: profile.skills_count },
        { label: "views", value: profile.total_views },
        { label: "favoritos", value: profile.total_favorites },
       ].map((item) => (
        <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-center">
         <dd className="font-mono text-lg text-zinc-100">{formatNumber(Number(item.value))}</dd>
         <dt className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-600">{item.label}</dt>
        </div>
       ))}
      </dl>
     </div>
    </div>
   </header>

   <section>
    <div className="mb-5 flex items-end justify-between gap-4">
     <h2 className="text-xl font-semibold text-zinc-100">Publicações</h2>
     <Link href="/explorar" className="text-sm text-zinc-400 hover:text-zinc-300">
      explorar acervo
     </Link>
    </div>
    {isOwner || canModerate ? (
     <p className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] px-4 py-2.5 text-xs text-amber-200/90">
      Você está vendo este perfil como {isOwner ? "autor" : "administrador"}: publicações em
      revisão e rejeitadas também aparecem aqui.
     </p>
    ) : null}
    <SkillList
     skills={skills}
     emptyTitle="Nenhuma publicação"
     emptyDescription={
      isOwner
       ? "Você ainda não publicou recursos — comece em Publicar."
       : "Este membro ainda não publicou recursos."
     }
    />
   </section>
  </div>
 );
}
