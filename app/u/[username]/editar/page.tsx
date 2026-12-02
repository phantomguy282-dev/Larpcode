// language: TypeScript, file: app/u/[username]/editar/page.tsx, target: Next.js 15
// *Only the profile owner (or an admin) reaches this page; the API repeats the check.*

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProfileForm } from "@/components/profile-form";
import { SetupNotice } from "@/components/setup-notice";
import { getSessionUser } from "@/lib/auth";
import { configStatus } from "@/lib/env";
import { getPublicProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editar perfil",
  description: "Atualize sua foto, biografia e links do perfil.",
  robots: { index: false, follow: false },
};

type Context = { params: Promise<{ username: string }> };

export default async function EditProfilePage({ params }: Context) {
  const config = configStatus();
  if (!config.ready) return <SetupNotice status={config} />;

  const { username } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/u/${username}/editar`);

  const profile = await getPublicProfile(username);
  if (!profile) notFound();
  if (profile.user_id !== user.id && user.role !== "admin") notFound();

  return (
    <div className="shell max-w-3xl space-y-6 py-10">
      <header className="space-y-2">
        <Link
          href={`/u/${profile.username}`}
          className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-zinc-300"
        >
          <ArrowLeft size={13} /> voltar ao perfil
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Editar perfil</h1>
        <p className="text-sm text-muted">
          Sua foto aparece ao lado das publicações e no topo do site.
        </p>
      </header>

      <ProfileForm
        initial={{
          username: profile.username,
          displayName: profile.display_name || profile.username,
          bio: profile.bio ?? "",
          location: profile.location ?? "",
          website: profile.website ?? "",
          github: profile.github ?? "",
          accent: profile.accent || "indigo",
          avatarUrl: profile.avatar_url ?? null,
        }}
      />
    </div>
  );
}
