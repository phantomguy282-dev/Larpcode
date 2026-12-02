// language: TypeScript, file: components/state-view.tsx, target: Next.js 15 client
// *Single source for empty / loading / error states so every list page looks the same.*

"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function LoadingState({ label = "Carregando…" }: { label?: string }) {
  return (
    <div className="panel flex items-center gap-3 p-6" role="status" aria-live="polite">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

export function EmptyState({
  title = "Nada por aqui ainda",
  description,
  actionLabel,
  actionHref,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="panel flex flex-col items-center gap-3 p-10 text-center">
      <span className="text-2xl" aria-hidden>
        ⌁
      </span>
      <p className="font-semibold">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted">{description}</p> : null}
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="btn btn-primary mt-2">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "Algo quebrou",
  description = "Não foi possível carregar o conteúdo. Tente novamente.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="panel flex flex-col items-center gap-3 border-red-500/25 p-10 text-center" role="alert">
      <span className="text-2xl" aria-hidden>
        ⚠
      </span>
      <p className="font-semibold text-red-400">{title}</p>
      <p className="max-w-md text-sm text-muted">{description}</p>
      {onRetry ? (
        <button type="button" className="btn mt-2" onClick={onRetry}>
          Tentar de novo
        </button>
      ) : null}
    </div>
  );
}

export function SuccessToast({ message }: { message: string }) {
  return (
    <div
      className={cn(
        "rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300",
      )}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
