// language: TypeScript, file: components/site-header.tsx, target: Next.js 15
// *Server component: session is read from the httpOnly cookie, never from client storage.*

import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { LogoutButton } from "@/components/logout-button";
import { getSessionUser } from "@/lib/auth";

export async function SiteHeader() {
  const user = await getSessionUser();
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur-xl">
      <div className="shell flex h-24 items-center justify-between gap-4 sm:h-28">
        <Link href="/" className="group flex items-center" aria-label="larpcode — página inicial">
          <Image
            src="/larpcode_simbol.png"
            alt="larpcode"
            width={644}
            height={803}
            priority
            className="h-16 w-auto object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] transition-transform duration-200 group-hover:scale-105 sm:h-24"
          />
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/explorar" className="btn border-transparent bg-transparent px-2.5 text-zinc-400 hover:text-zinc-100 sm:px-3.5">
            Explorar
          </Link>
          <Link href="/publicar" className="btn border-transparent bg-transparent px-2.5 text-zinc-400 hover:text-zinc-100 sm:px-3.5">
            Publicar
          </Link>
          {user ? (
            <>
              <Link href="/favoritos" className="btn border-transparent bg-transparent px-2.5 text-zinc-400 hover:text-zinc-100 sm:px-3.5">
                Favoritos
              </Link>
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  className="btn border-white/40 bg-white/10 px-2.5 text-zinc-300 hover:bg-white/20 sm:px-3.5"
                >
                  Admin
                </Link>
              ) : null}
              <Link
                href={`/u/${user.username}`}
                className="btn gap-2 px-2 py-1.5 sm:px-2.5"
                title={`@${user.username}`}
              >
                <Avatar src={user.avatarUrl} name={user.displayName || user.username} size="sm" />
                <span className="hidden max-w-28 truncate sm:inline">@{user.username}</span>
              </Link>
              <LogoutButton />
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
