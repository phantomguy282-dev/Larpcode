// language: TypeScript, file: components/profile-form.tsx, target: Next.js 15 client
// *Avatar bytes never reach MySQL: the browser reads the file as a data URL, the API writes it
//  under /public/avatars and returns only the path, which is what the form keeps in state.*

"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ACCENTS, cn } from "@/lib/utils";

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPTED = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

export interface ProfileFormInitial {
  username: string;
  displayName: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  accent: string;
  avatarUrl: string | null;
}

type Status = { kind: "idle" | "saving" | "ok" | "error"; message?: string };

export function ProfileForm({ initial }: { initial: ProfileFormInitial }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio);
  const [location, setLocation] = useState(initial.location);
  const [website, setWebsite] = useState(initial.website);
  const [github, setGithub] = useState(initial.github);
  const [accent, setAccent] = useState(initial.accent || "indigo");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initial.avatarUrl);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function uploadAvatar(file: File) {
    setStatus({ kind: "idle" });
    if (!ACCEPTED.includes(file.type)) {
      setStatus({ kind: "error", message: "Use uma imagem PNG, JPEG ou WEBP." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setStatus({ kind: "error", message: "Imagem muito grande (máximo 2 MB)." });
      return;
    }

    setAvatarBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
        reader.readAsDataURL(file);
      });

      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await response.json().catch(() => ({}))) as { avatarUrl?: string; error?: string };
      if (!response.ok || !data.avatarUrl) throw new Error(data.error ?? "Falha ao enviar a imagem.");

      setAvatarUrl(data.avatarUrl);
      setStatus({ kind: "ok", message: "Foto atualizada." });
      router.refresh();
    } catch (cause) {
      setStatus({
        kind: "error",
        message: cause instanceof Error ? cause.message : "Falha ao enviar a imagem.",
      });
    } finally {
      setAvatarBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeAvatar() {
    if (!window.confirm("Remover sua foto de perfil?")) return;
    setAvatarBusy(true);
    setStatus({ kind: "idle" });
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Falha ao remover a foto.");
      }
      setAvatarUrl(null);
      setStatus({ kind: "ok", message: "Foto removida." });
      router.refresh();
    } catch (cause) {
      setStatus({
        kind: "error",
        message: cause instanceof Error ? cause.message : "Falha ao remover a foto.",
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "saving" });
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          bio: bio.trim(),
          location: location.trim(),
          website: website.trim(),
          github: github.trim(),
          accent,
          avatarUrl: avatarUrl ?? "",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Falha ao salvar o perfil.");

      setStatus({ kind: "ok", message: "Perfil salvo." });
      router.refresh();
    } catch (cause) {
      setStatus({
        kind: "error",
        message: cause instanceof Error ? cause.message : "Falha ao salvar o perfil.",
      });
    }
  }

  const busy = avatarBusy || status.kind === "saving";

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-5">
          <span
            className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-ink-800 font-mono text-2xl font-semibold text-zinc-300"
            style={avatarUrl ? undefined : { background: `linear-gradient(135deg, ${accentColor(accent)}, #131318)` }}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Sua foto de perfil" className="h-full w-full object-cover" />
            ) : (
              <span aria-hidden>{displayName.trim().charAt(0).toUpperCase() || "?"}</span>
            )}
          </span>

          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-sm font-medium text-zinc-200">Foto de perfil</p>
            <p className="text-xs text-muted">
              PNG, JPEG ou WEBP · até 2 MB. A imagem é gravada no servidor e o perfil guarda apenas o
              caminho.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadAvatar(file);
                }}
              />
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                {avatarBusy ? "Enviando..." : avatarUrl ? "Trocar foto" : "Enviar foto"}
              </button>
              {avatarUrl ? (
                <button type="button" className="btn btn-danger" disabled={busy} onClick={removeAvatar}>
                  Remover
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Nome de exibição</span>
            <input
              className="input"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={80}
              required
            />
          </label>

          <label className="block">
            <span className="label">Usuário</span>
            <input className="input opacity-60" value={`@${initial.username}`} readOnly disabled />
          </label>
        </div>

        <label className="block">
          <span className="label">Biografia</span>
          <textarea
            className="input min-h-28 resize-y"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            maxLength={2000}
            placeholder="O que você publica, estuda ou constrói."
          />
          <span className="mt-1 block text-right text-[11px] text-zinc-600">{bio.length}/2000</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Localização</span>
            <input
              className="input"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              maxLength={120}
              placeholder="Cidade, país"
            />
          </label>

          <label className="block">
            <span className="label">GitHub</span>
            <input
              className="input"
              value={github}
              onChange={(event) => setGithub(event.target.value)}
              maxLength={120}
              placeholder="usuario"
            />
          </label>
        </div>

        <label className="block">
          <span className="label">Site</span>
          <input
            className="input"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            maxLength={255}
            placeholder="https://exemplo.com"
            inputMode="url"
          />
        </label>

        <fieldset>
          <legend className="label">Cor de destaque</legend>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setAccent(item.value)}
                aria-pressed={accent === item.value}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition",
                  accent === item.value
                    ? "border-white/30 bg-white/[0.08] text-zinc-100"
                    : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20",
                )}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ background: item.hex }}
                  aria-hidden
                />
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          role="status"
          className={cn(
            "text-sm",
            status.kind === "error" && "text-rose-300",
            status.kind === "ok" && "text-emerald-300",
            (status.kind === "idle" || status.kind === "saving") && "text-muted",
          )}
        >
          {status.kind === "saving" ? "Salvando..." : status.message ?? ""}
        </p>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {status.kind === "saving" ? "Salvando..." : "Salvar perfil"}
        </button>
      </div>
    </form>
  );
}

function accentColor(value: string): string {
  return ACCENTS.find((item) => item.value === value)?.hex ?? ACCENTS[0].hex;
}
