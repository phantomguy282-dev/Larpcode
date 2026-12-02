// language: TypeScript, file: app/error.tsx, target: Next.js 15 client
// *Route-level error boundary; reset re-renders the segment without a full reload.*

"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function ErrorPage({
 error,
 reset,
}: {
 error: Error & { digest?: string };
 reset: () => void;
}) {
 return (
 <div className="shell flex min-h-[60vh] items-center justify-center py-16">
 <div className="panel w-full max-w-lg space-y-5 p-8 text-center">
 <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
 <AlertTriangle size={22} />
 </span>
 <div className="space-y-2">
 <h1 className="text-xl font-semibold text-zinc-50">Algo quebrou por aqui</h1>
 <p className="text-sm leading-relaxed text-muted">
 Não foi possível carregar esta página. Tente novamente — se o erro persistir, volte ao acervo.
 </p>
 {error.digest ? (
 <p className="font-mono text-[11px] text-zinc-600">ref: {error.digest}</p>
 ) : null}
 </div>
 <div className="flex justify-center gap-3">
 <button type="button" className="btn btn-primary" onClick={reset}>
 tentar de novo
 </button>
 <Link href="/explorar" className="btn">
 voltar ao acervo
 </Link>
 </div>
 </div>
 </div>
 );
}
