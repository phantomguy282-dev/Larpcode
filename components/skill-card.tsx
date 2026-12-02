// language: TypeScript, file: components/skill-card.tsx, target: Next.js 15
// *Server component — no client JS until the favorite button mounts.*

import Link from "next/link";
import type { SkillListRow } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export function SkillCard({ skill }: { skill: SkillListRow }) {
  const tags = skill.tags
    ? skill.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 4)
    : [];

  return (
    <article className="panel group relative flex h-full flex-col gap-3 p-5 transition hover:border-white/40 hover:bg-ink-750">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/s/${skill.slug}`} className="min-w-0">
          <h3 className="truncate font-semibold leading-snug group-hover:text-zinc-300">
            {skill.title}
          </h3>
        </Link>
        {skill.category_name ? (
          <span className="badge shrink-0">{skill.category_name}</span>
        ) : null}
      </div>

      {skill.summary ? (
        <p className="line-clamp-2 text-sm text-muted">{skill.summary}</p>
      ) : (
        <p className="line-clamp-2 text-sm italic text-muted/60">sem descrição</p>
      )}

      {tags.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/explorar?tag=${encodeURIComponent(tag)}`}
                className="rounded bg-ink-700 px-2 py-0.5 text-[11px] text-muted transition hover:bg-white/20 hover:text-zinc-300"
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <footer className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <Link
          href={skill.author_username ? `/u/${skill.author_username}` : "#"}
          className="truncate transition hover:text-zinc-300"
        >
          {skill.author_name || skill.author_username || "autor"}
        </Link>
        <span className="flex shrink-0 items-center gap-3">
          <span title="visualizações">◉ {formatNumber(skill.views_count ?? 0)}</span>
          <span title="favoritos">♥ {formatNumber(skill.favorites_count ?? 0)}</span>
        </span>
      </footer>
    </article>
  );
}
