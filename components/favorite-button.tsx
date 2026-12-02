// language: TypeScript, file: components/favorite-button.tsx, target: Next.js 15 client
// *Optimistic flip, server value wins; anonymous visitors get a link to /login.*

"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

export function FavoriteButton({
  slug,
  initial,
  authenticated,
  count,
}: {
  slug: string;
  initial: boolean;
  authenticated: boolean;
  count: number;
}) {
  const [favorite, setFavorite] = useState(initial);
  const [total, setTotal] = useState(count);
  const [pending, startTransition] = useTransition();

  if (!authenticated) {
    return (
      <Link href="/login" className="btn" title="Entre para favoritar">
        ♥ Favoritar
      </Link>
    );
  }

  async function toggle() {
    const optimistic = !favorite;
    setFavorite(optimistic);
    setTotal((value) => Math.max(0, value + (optimistic ? 1 : -1)));
    try {
      const response = await fetch(`/api/skills/${slug}/favorite`, { method: "POST" });
      if (!response.ok) throw new Error("falha");
      const data = (await response.json()) as { favorite?: boolean };
      const next = Boolean(data.favorite);
      setFavorite(next);
      startTransition(() => {});
    } catch {
      setFavorite(!optimistic);
      setTotal((value) => Math.max(0, value + (optimistic ? -1 : 1)));
    }
  }

  return (
    <button
      type="button"
      className={favorite ? "btn btn-primary" : "btn"}
      onClick={toggle}
      disabled={pending}
      aria-pressed={favorite}
    >
      {favorite ? "♥ Favoritado" : "♡ Favoritar"} · {total}
    </button>
  );
}
