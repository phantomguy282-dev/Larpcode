// language: TypeScript, file: components/pagination.tsx, target: Next.js 15
// *Builds page links from Paginated metadata; disabled states are not anchors.*

import Link from "next/link";

function pageHref(base: string, page: number, params: Record<string, string>) {
  const url = new URL(base, "http://local");
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  if (page > 1) url.searchParams.set("page", String(page));
  else url.searchParams.delete("page");
  return url.pathname + url.search;
}

export function Pagination({
  base,
  page,
  totalPages,
  params = {},
}: {
  base: string;
  page: number;
  totalPages: number;
  params?: Record<string, string>;
}) {
  if (totalPages <= 1) return null;

  const window = 2;
  const pages: number[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= window) pages.push(p);
  }

  const items: (number | "gap")[] = [];
  let last = 0;
  for (const p of pages) {
    if (p - last > 1) items.push("gap");
    items.push(p);
    last = p;
  }

  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Paginação">
      {prevDisabled ? (
        <span className="btn cursor-not-allowed opacity-40" aria-disabled>
          ← Anterior
        </span>
      ) : (
        <Link href={pageHref(base, page - 1, params)} className="btn">
          ← Anterior
        </Link>
      )}

      {items.map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : item === page ? (
          <span
            key={item}
            className="btn btn-primary cursor-default"
            aria-current="page"
          >
            {item}
          </span>
        ) : (
          <Link key={item} href={pageHref(base, item, params)} className="btn">
            {item}
          </Link>
        ),
      )}

      {nextDisabled ? (
        <span className="btn cursor-not-allowed opacity-40" aria-disabled>
          Próxima →
        </span>
      ) : (
        <Link href={pageHref(base, page + 1, params)} className="btn">
          Próxima →
        </Link>
      )}
    </nav>
  );
}
