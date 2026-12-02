// language: TypeScript, file: components/admin-console.tsx, target: Next.js 15 client
// *Everything the operator touches lives here: the review queue, IP bans and admin keys.*
// *The server re-checks the role on every request; this component never trusts itself.*

"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldBan,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import type {
  AdminKeyRecord,
  AdminOverview,
  IpBanRecord,
  ModerationLogRecord,
  SkillListRow,
} from "@/lib/types";
import { cn, formatDateTime, relativeTime } from "@/lib/utils";

type Tab = "overview" | "moderation" | "bans" | "keys";
type Stats = AdminOverview["stats"];

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "overview", label: "Visão geral" },
  { id: "moderation", label: "Moderação" },
  { id: "bans", label: "Banimentos" },
  { id: "keys", label: "Keys" },
];

function isBanActive(ban: IpBanRecord): boolean {
  if (!ban.expires_at) return true;
  return new Date(ban.expires_at).getTime() > Date.now();
}

function activeBanCount(bans: IpBanRecord[]): number {
  return bans.reduce((total, ban) => total + (isBanActive(ban) ? 1 : 0), 0);
}

function shortHash(hash: string): string {
  return hash.length > 18 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;
}

export function AdminConsole({
  initial,
  admin,
}: {
  initial: AdminOverview;
  admin: { username: string; displayName: string; avatarUrl: string | null };
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats>(initial.stats);
  const [queue, setQueue] = useState<SkillListRow[]>(initial.queue);
  const [log, setLog] = useState<ModerationLogRecord[]>(initial.recentLog);
  const [bans, setBans] = useState<IpBanRecord[]>(initial.bans);
  const [keys, setKeys] = useState<AdminKeyRecord[]>(initial.keys);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function flash(message: string) {
    setNotice(message);
    setError(null);
  }

  function fail(message: string) {
    setError(message);
    setNotice(null);
  }

  return (
    <div className="space-y-8">
      <header className="panel relative overflow-hidden p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-white/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-300">
              Área restrita
            </p>
            <h1 className="mt-2 flex items-center gap-2 text-3xl font-semibold tracking-tight text-zinc-50">
              <ShieldCheck className="h-7 w-7 text-zinc-300" aria-hidden />
              Administração
            </h1>
            <p className="mt-2 text-sm text-muted">
              Sessão de <span className="text-zinc-300">@{admin.username}</span> ·{" "}
              {admin.displayName || admin.username}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/explorar" className="btn text-sm">
              Voltar ao site
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7" aria-label="Métricas">
        <Stat label="Publicações" value={stats.skills} />
        <Stat label="Na fila" value={stats.pending} tone="amber" />
        <Stat label="Aprovadas" value={stats.approved} tone="emerald" />
        <Stat label="Rejeitadas" value={stats.rejected} tone="rose" />
        <Stat label="Membros" value={stats.members} />
        <Stat label="Bans ativos" value={stats.activeBans} tone="rose" />
        <Stat label="Keys ativas" value={stats.adminKeys} tone="indigo" />
      </section>

      {(error || notice) && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            error
              ? "border-red-500/30 bg-red-500/10 text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
          )}
          role={error ? "alert" : "status"}
        >
          {error ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          <span className="min-w-0 break-words">{error ?? notice}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções do painel">
        {TABS.map((item) => {
          const selected = tab === item.id;
          const badge = item.id === "moderation" ? stats.pending : item.id === "bans" ? stats.activeBans : 0;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={cn(
                "btn text-sm",
                selected ? "btn-primary" : "bg-white/[0.03]",
              )}
            >
              {item.label}
              {badge > 0 && (
                <span
                  className={cn(
                    "ml-2 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                    selected ? "bg-black/25 text-white" : "bg-amber-500/15 text-amber-300",
                  )}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <Overview log={log} />}

      {tab === "moderation" && (
        <ModerationPanel
          queue={queue}
          busy={busy}
          setBusy={setBusy}
          onError={fail}
          onNotice={flash}
          onDone={(skill, action, reason) => {
            setQueue((prev) => prev.filter((item) => item.id !== skill.id));
            setStats((prev) => ({
              ...prev,
              pending: Math.max(0, prev.pending - 1),
              approved: action === "approve" ? prev.approved + 1 : prev.approved,
              rejected: action === "reject" ? prev.rejected + 1 : prev.rejected,
            }));
            setLog((prev) =>
              [
                {
                  id: Date.now(),
                  skill_id: skill.id,
                  admin_id: 0,
                  action,
                  reason,
                  created_at: new Date().toISOString(),
                  skill_title: skill.title,
                  skill_slug: skill.slug,
                  admin_username: admin.username,
                },
                ...prev,
              ].slice(0, 20),
            );
          }}
        />
      )}

      {tab === "bans" && (
        <BansPanel
          bans={bans}
          busy={busy}
          setBusy={setBusy}
          onError={fail}
          onNotice={flash}
          onBans={(next) => {
            setBans(next);
            setStats((prev) => ({ ...prev, activeBans: activeBanCount(next) }));
          }}
        />
      )}

      {tab === "keys" && (
        <KeysPanel
          keys={keys}
          busy={busy}
          setBusy={setBusy}
          onError={fail}
          onNotice={flash}
          onKeys={(next) => {
            setKeys(next);
            setStats((prev) => ({
              ...prev,
              adminKeys: next.filter((item) => item.revoked === 0).length,
            }));
          }}
        />
      )}
    </div>
  );
}

/* ── Métricas ────────────────────────────────────────────────────────────── */

function Stat({
  label,
  value,
  tone = "zinc",
}: {
  label: string;
  value: number;
  tone?: "zinc" | "amber" | "emerald" | "rose" | "indigo";
}) {
  const tones: Record<string, string> = {
    zinc: "text-zinc-100",
    amber: "text-amber-300",
    emerald: "text-emerald-300",
    rose: "text-rose-300",
    indigo: "text-zinc-300",
  };
  return (
    <div className="panel p-4">
      <p className="text-[11px] uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", tones[tone])}>{value}</p>
    </div>
  );
}

/* ── Visão geral ─────────────────────────────────────────────────────────── */

function Overview({ log }: { log: ModerationLogRecord[] }) {
  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Últimas decisões</h2>
        <span className="badge">auditoria</span>
      </div>
      {log.length === 0 ? (
        <p className="mt-4 text-sm text-muted">
          Nenhuma moderação registrada ainda. Aprovações e rejeições aparecem aqui.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-white/5">
          {log.map((entry) => (
            <li key={`${entry.id}-${entry.created_at}`} className="flex flex-wrap items-start gap-3 py-3">
              <span
                className={cn(
                  "mt-0.5 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                  entry.action === "approve"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300",
                )}
              >
                {entry.action === "approve" ? "aprovado" : "rejeitado"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-zinc-200">
                  {entry.skill_slug ? (
                    <Link href={`/s/${entry.skill_slug}`} className="hover:text-zinc-300 hover:underline">
                      {entry.skill_title ?? `#${entry.skill_id}`}
                    </Link>
                  ) : (
                    (entry.skill_title ?? `#${entry.skill_id}`)
                  )}
                </p>
                {entry.reason ? (
                  <p className="mt-0.5 text-xs text-muted">{entry.reason}</p>
                ) : null}
              </div>
              <span className="text-xs text-zinc-500" title={formatDateTime(entry.created_at)}>
                {relativeTime(entry.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── Moderação ───────────────────────────────────────────────────────────── */

function ModerationPanel({
  queue,
  busy,
  setBusy,
  onError,
  onNotice,
  onDone,
}: {
  queue: SkillListRow[];
  busy: string | null;
  setBusy: (value: string | null) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  onDone: (skill: SkillListRow, action: "approve" | "reject", reason: string) => void;
}) {
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [openReject, setOpenReject] = useState<number | null>(null);

  async function decide(skill: SkillListRow, action: "approve" | "reject") {
    const reason = action === "reject" ? (reasons[skill.id] ?? "").trim() : "";
    if (action === "reject" && !reason) {
      onError("Escreva o motivo da rejeição — o autor precisa saber o que corrigir.");
      return;
    }
    setBusy(`mod-${skill.id}`);
    try {
      const response = await fetch(`/api/admin/moderation/${skill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        onError(data.error ?? "Não foi possível registrar a decisão.");
        return;
      }
      onDone(skill, action, reason);
      onNotice(
        action === "approve"
          ? `“${skill.title}” foi aprovado e já está público.`
          : `“${skill.title}” foi rejeitado.`,
      );
      setOpenReject(null);
      setReasons((prev) => {
        const next = { ...prev };
        delete next[skill.id];
        return next;
      });
    } catch {
      onError("Falha de rede ao moderar. Tente novamente.");
    } finally {
      setBusy(null);
    }
  }

  if (queue.length === 0) {
    return (
      <section className="panel flex flex-col items-center gap-2 p-10 text-center">
        <ShieldCheck className="h-8 w-8 text-emerald-400" aria-hidden />
        <p className="font-semibold">Fila vazia</p>
        <p className="text-sm text-muted">Tudo revisado. Novas publicações aparecem aqui automaticamente.</p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Aguardando revisão</h2>
        <span className="badge">{queue.length} na fila</span>
      </div>

      <ul className="space-y-4">
        {queue.map((skill) => {
          const working = busy === `mod-${skill.id}`;
          const rejecting = openReject === skill.id;
          return (
            <li key={skill.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/s/${skill.slug}`}
                    className="text-base font-semibold text-zinc-100 hover:text-zinc-300 hover:underline"
                  >
                    {skill.title}
                  </Link>
                  <p className="mt-1 text-xs text-muted">
                    @{skill.author_username} · {skill.category_name ?? "sem categoria"} ·{" "}
                    {relativeTime(skill.created_at)}
                    {skill.file_name ? ` · ${skill.file_name}` : ""}
                  </p>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{skill.summary}</p>
                </div>
                <span className="badge border-amber-500/30 bg-amber-500/10 text-amber-300">pending</span>
              </div>

              {rejecting && (
                <label className="label mt-4 block">
                  Motivo da rejeição
                  <textarea
                    className="input mt-1 min-h-[72px] resize-y"
                    value={reasons[skill.id] ?? ""}
                    onChange={(event) =>
                      setReasons((prev) => ({ ...prev, [skill.id]: event.target.value }))
                    }
                    maxLength={300}
                    placeholder="Ex.: conteúdo duplicado, links suspeitos, fora do escopo…"
                    autoFocus
                  />
                </label>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-primary text-sm"
                  disabled={working}
                  onClick={() => decide(skill, "approve")}
                >
                  {working ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
                  Aprovar
                </button>

                {rejecting ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-danger text-sm"
                      disabled={working}
                      onClick={() => decide(skill, "reject")}
                    >
                      {working ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
                      Confirmar rejeição
                    </button>
                    <button
                      type="button"
                      className="btn text-sm"
                      disabled={working}
                      onClick={() => setOpenReject(null)}
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger text-sm"
                    disabled={working}
                    onClick={() => setOpenReject(skill.id)}
                  >
                    <X className="h-4 w-4" aria-hidden />
                    Rejeitar
                  </button>
                )}

                <Link href={`/s/${skill.slug}`} className="btn text-sm" target="_blank" rel="noreferrer">
                  Ver página
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Banimentos ──────────────────────────────────────────────────────────── */

function BansPanel({
  bans,
  busy,
  setBusy,
  onError,
  onNotice,
  onBans,
}: {
  bans: IpBanRecord[];
  busy: string | null;
  setBusy: (value: string | null) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  onBans: (bans: IpBanRecord[]) => void;
}) {
  const [ip, setIp] = useState("");
  const [reason, setReason] = useState("");
  const [expires, setExpires] = useState("");

  const sorted = useMemo(
    () =>
      [...bans].sort((a, b) => {
        const activeDelta = Number(isBanActive(b)) - Number(isBanActive(a));
        if (activeDelta !== 0) return activeDelta;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }),
    [bans],
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy("ban-create");
    try {
      const response = await fetch("/api/admin/bans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ip: ip.trim(),
          reason: reason.trim(),
          expiresAt: expires ? new Date(expires).toISOString() : null,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        bans?: IpBanRecord[];
      };
      if (!response.ok || !data.bans) {
        onError(data.error ?? "Não foi possível criar o banimento.");
        return;
      }
      onBans(data.bans);
      setIp("");
      setReason("");
      setExpires("");
      onNotice("Banimento registrado.");
    } catch {
      onError("Falha de rede ao criar o banimento.");
    } finally {
      setBusy(null);
    }
  }

  async function patchBan(ban: IpBanRecord, body: Record<string, unknown>, message: string) {
    setBusy(`ban-${ban.id}`);
    try {
      const response = await fetch(`/api/admin/bans/${ban.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        bans?: IpBanRecord[];
      };
      if (!response.ok || !data.bans) {
        onError(data.error ?? "Não foi possível atualizar o banimento.");
        return;
      }
      onBans(data.bans);
      onNotice(message);
    } catch {
      onError("Falha de rede ao atualizar o banimento.");
    } finally {
      setBusy(null);
    }
  }

  async function removeBan(ban: IpBanRecord) {
    if (!window.confirm("Remover este banimento do histórico? A ação não pode ser desfeita.")) return;
    setBusy(`ban-${ban.id}`);
    try {
      const response = await fetch(`/api/admin/bans/${ban.id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        bans?: IpBanRecord[];
      };
      if (!response.ok || !data.bans) {
        onError(data.error ?? "Não foi possível remover o banimento.");
        return;
      }
      onBans(data.bans);
      onNotice("Banimento removido.");
    } catch {
      onError("Falha de rede ao remover o banimento.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="panel space-y-4 p-6">
        <div className="flex items-center gap-2">
          <ShieldBan className="h-5 w-5 text-rose-300" aria-hidden />
          <h2 className="text-lg font-semibold">Novo banimento</h2>
        </div>
        <p className="text-xs text-muted">
          O IP nunca é gravado em claro: guardamos apenas o hash salgado. Você também pode colar um
          hash de 64 caracteres para reaplicar um ban já existente.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label">
            IP ou hash
            <input
              className="input mt-1 font-mono text-xs"
              value={ip}
              onChange={(event) => setIp(event.target.value)}
              placeholder="203.0.113.10 ou a1b2…"
              maxLength={191}
              required
            />
          </label>
          <label className="label">
            Expira em <span className="text-muted">(vazio = permanente)</span>
            <input
              className="input mt-1"
              type="datetime-local"
              value={expires}
              onChange={(event) => setExpires(event.target.value)}
            />
          </label>
        </div>
        <label className="label">
          Motivo
          <input
            className="input mt-1"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ex.: spam em massa, abuso, conteúdo ilegal…"
            maxLength={300}
            required
          />
        </label>
        <button type="submit" className="btn btn-danger text-sm" disabled={busy === "ban-create"}>
          {busy === "ban-create" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <ShieldBan className="h-4 w-4" aria-hidden />
          )}
          Banir
        </button>
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Histórico</h2>
          <span className="badge">{activeBanCount(bans)} ativos de {bans.length}</span>
        </div>

        {sorted.length === 0 ? (
          <p className="panel p-6 text-sm text-muted">Nenhum banimento registrado.</p>
        ) : (
          <ul className="space-y-3">
            {sorted.map((ban) => {
              const active = isBanActive(ban);
              const working = busy === `ban-${ban.id}`;
              return (
                <li key={ban.id} className="panel p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono text-xs text-zinc-300" title={ban.ip_hash}>
                          {shortHash(ban.ip_hash)}
                        </code>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                            active
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-white/5 text-zinc-500",
                          )}
                        >
                          {active ? "ativo" : "expirado"}
                        </span>
                        <CopyHash hash={ban.ip_hash} />
                      </div>
                      <p className="mt-2 text-sm text-zinc-200">{ban.reason}</p>
                      <p className="mt-1 text-xs text-muted">
                        Criado {relativeTime(ban.created_at)}
                        {" · "}
                        {ban.expires_at ? `expira ${formatDateTime(ban.expires_at)}` : "permanente"}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {active ? (
                        <button
                          type="button"
                          className="btn text-sm"
                          disabled={working}
                          onClick={() =>
                            patchBan(
                              ban,
                              { reason: ban.reason, active: false },
                              "Banimento expirado.",
                            )
                          }
                        >
                          Expirar
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn text-sm"
                          disabled={working}
                          onClick={() =>
                            patchBan(
                              ban,
                              { reason: ban.reason, expiresAt: null, active: true },
                              "Banimento reativado.",
                            )
                          }
                        >
                          Reativar
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger text-sm"
                        disabled={working}
                        onClick={() => removeBan(ban)}
                      >
                        {working ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden />
                        )}
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[11px] text-zinc-400 transition hover:border-white/20 hover:text-zinc-200"
      title="Copiar hash completo"
    >
      {copied ? <Check className="h-3 w-3" aria-hidden /> : <Copy className="h-3 w-3" aria-hidden />}
      {copied ? "copiado" : "copiar"}
    </button>
  );
}

/* ── Keys ────────────────────────────────────────────────────────────────── */

function KeysPanel({
  keys,
  busy,
  setBusy,
  onError,
  onNotice,
  onKeys,
}: {
  keys: AdminKeyRecord[];
  busy: string | null;
  setBusy: (value: string | null) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  onKeys: (keys: AdminKeyRecord[]) => void;
}) {
  const [label, setLabel] = useState("");
  const [issued, setIssued] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy("key-create");
    setIssued(null);
    setCopied(false);
    try {
      const response = await fetch("/api/admin/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim() }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        key?: string;
        record?: { id: number; label: string };
      };
      if (!response.ok || !data.key || !data.record) {
        onError(data.error ?? "Não foi possível gerar a key.");
        return;
      }
      setIssued(data.key);
      setLabel("");
      onKeys([
        {
          id: data.record.id,
          label: data.record.label,
          created_by: null,
          created_at: new Date().toISOString(),
          revoked: 0,
        },
        ...keys,
      ]);
      onNotice("Key criada. Copie agora: ela não será exibida de novo.");
    } catch {
      onError("Falha de rede ao gerar a key.");
    } finally {
      setBusy(null);
    }
  }

  async function revoke(key: AdminKeyRecord) {
    if (!window.confirm(`Revogar a key “${key.label}”? Quem estiver usando perde o acesso de admin.`)) {
      return;
    }
    setBusy(`key-${key.id}`);
    try {
      const response = await fetch(`/api/admin/keys/${key.id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        onError(data.error ?? "Não foi possível revogar a key.");
        return;
      }
      onKeys(keys.map((item) => (item.id === key.id ? { ...item, revoked: 1 } : item)));
      onNotice("Key revogada.");
    } catch {
      onError("Falha de rede ao revogar a key.");
    } finally {
      setBusy(null);
    }
  }

  async function copyIssued() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="panel space-y-4 p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-zinc-300" aria-hidden />
          <h2 className="text-lg font-semibold">Gerar key de administração</h2>
        </div>
        <p className="text-xs text-muted">
          Use esta key como senha no login normal com o usuário <span className="text-zinc-200">admin</span>.
          Só o hash fica no banco — o texto abaixo aparece uma única vez.
        </p>
        <label className="label">
          Identificação
          <input
            className="input mt-1"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Ex.: moderação — Ana"
            maxLength={80}
            required
          />
        </label>
        <button type="submit" className="btn btn-primary text-sm" disabled={busy === "key-create"}>
          {busy === "key-create" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <KeyRound className="h-4 w-4" aria-hidden />
          )}
          Gerar key
        </button>

        {issued && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-4 w-4" aria-hidden />
              Copie agora — não será exibida novamente
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-lg border border-white/10 bg-ink-950 px-3 py-2 font-mono text-xs text-zinc-100">
                {issued}
              </code>
              <button type="button" className="btn text-sm" onClick={copyIssued}>
                {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              Login: em{" "}
              <Link href="/login" className="text-zinc-300 hover:underline">
                /login
              </Link>
              , use o usuário <span className="text-zinc-300">admin</span> e a key como senha.
            </p>
          </div>
        )}
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Keys emitidas</h2>
          <span className="badge">{keys.filter((key) => key.revoked === 0).length} ativas</span>
        </div>

        {keys.length === 0 ? (
          <p className="panel p-6 text-sm text-muted">Nenhuma key emitida.</p>
        ) : (
          <ul className="space-y-3">
            {keys.map((key) => {
              const active = key.revoked === 0;
              const working = busy === `key-${key.id}`;
              return (
                <li
                  key={key.id}
                  className="panel flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                      {key.label}
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                          active
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-white/5 text-zinc-500",
                        )}
                      >
                        {active ? "ativa" : "revogada"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      criada {relativeTime(key.created_at)} · #{key.id}
                    </p>
                  </div>
                  {active ? (
                    <button
                      type="button"
                      className="btn btn-danger text-sm"
                      disabled={working}
                      onClick={() => revoke(key)}
                    >
                      {working ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <X className="h-4 w-4" aria-hidden />
                      )}
                      Revogar
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-600">
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                      sem acesso
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
