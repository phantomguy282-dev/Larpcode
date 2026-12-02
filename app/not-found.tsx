// language: TypeScript, file: app/not-found.tsx, target: Next.js 15
// *Covers unknown routes and every notFound() call in pages and route handlers.*

import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
 return (
 <div className="shell flex min-h-[60vh] items-center justify-center py-16">
 <div className="panel w-full max-w-lg space-y-5 p-8 text-center">
 <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300">
 <Compass size={22} />
 </span>
 <div className="space-y-2">
 <p className="font-mono text-xs text-zinc-300">404 / rota inexistente</p>
 <h1 className="text-xl font-semibold text-zinc-50">Nada encontrado nesta frequência</h1>
 <p className="text-sm leading-relaxed text-muted">
 O recurso pode ter sido removido, renomeado ou nunca existiu.
 </p>
 </div>
 <div className="flex justify-center gap-3">
 <Link href="/explorar" className="btn btn-primary">
 explorar acervo
 </Link>
 <Link href="/" className="btn">
 início
 </Link>
 </div>
 </div>
 </div>
 );
}
