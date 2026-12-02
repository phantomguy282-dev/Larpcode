// language: TypeScript, file: components/site-footer.tsx, target: Next.js 15

import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-white/[0.06] py-8">
      <div className="shell flex flex-col items-start justify-between gap-3 text-xs text-zinc-600 sm:flex-row sm:items-center">
        <p>
          <span className="font-mono text-zinc-500">larpcode</span> — prompts, agentes e conhecimento em aberto.
        </p>
        <div className="flex gap-4">
          <Link href="/explorar" className="hover:text-zinc-300">Explorar</Link>
          <Link href="/categorias" className="hover:text-zinc-300">Categorias</Link>
          <Link href="/publicar" className="hover:text-zinc-300">Publicar</Link>
        </div>
      </div>
    </footer>
  );
}
