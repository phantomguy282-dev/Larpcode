// language: TypeScript, file: components/setup-notice.tsx, target: Next.js 15 server
// *Actionable fallback for public pages when DATABASE_URL / AUTH_SECRET are absent.*

import Link from "next/link";
import { ArrowRight, Database, KeyRound, Terminal } from "lucide-react";
import type { ConfigStatus } from "@/lib/env";

export function SetupNotice({ status }: { status: ConfigStatus }) {
  const needsDb = status.missing.includes("DATABASE_URL");
  const needsSecret = status.missing.includes("AUTH_SECRET");

  return (
    <div className="shell flex min-h-[70vh] items-center justify-center py-16">
      <div className="panel w-full max-w-2xl space-y-6 p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-zinc-300">
          <Terminal size={22} />
        </span>
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Configure o ambiente para abrir o acervo
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            A aplicação está rodando sem as variáveis obrigatórias. Nenhuma senha foi inventada —
            preencha os valores reais no ambiente (arquivo <code>.env.local</code> local ou
            Environment Variables na Vercel) e recarregue esta página.
          </p>
        </div>

        {status.details.some((detail) => detail.includes("exemplo")) ? (
          <p className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] p-3 text-xs leading-relaxed text-amber-200/80">
            Valores de exemplo detectados no ambiente. Substitua-os no <code>.env.local</code> e
            reinicie o servidor antes de recarregar.
          </p>
        ) : null}

        <ul className="space-y-2">
          {needsDb ? (
            <li className="flex items-start gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
              <Database size={16} className="mt-0.5 shrink-0 text-zinc-300" />
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-xs font-semibold text-zinc-200">DATABASE_URL</p>
                <p className="text-xs leading-relaxed text-muted">
                  mysql://usuario:senha@host:3306/banco — a senha vem do painel do provedor.
                </p>
              </div>
            </li>
          ) : null}
          {needsSecret ? (
            <li className="flex items-start gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
              <KeyRound size={16} className="mt-0.5 shrink-0 text-zinc-300" />
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-xs font-semibold text-zinc-200">AUTH_SECRET</p>
                <p className="text-xs leading-relaxed text-muted">
                  Segredo de no mínimo 16 caracteres para assinar sessões (openssl rand -base64 48).
                </p>
              </div>
            </li>
          ) : null}
        </ul>

        {status.details.length > 0 ? (
          <p className="font-mono text-[11px] leading-relaxed text-zinc-600">
            {status.details.join(" · ")}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="btn btn-primary">
            Recarregar acervo <ArrowRight size={15} />
          </Link>
          <code className="font-mono text-[11px] text-zinc-600">
            cp .env.example .env.local &amp;&amp; preencha os valores
          </code>
        </div>
      </div>
    </div>
  );
}
