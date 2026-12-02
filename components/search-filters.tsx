// language: TypeScript, file: components/search-filters.tsx, target: Next.js 15 client
// *URL is the state. Every change pushes a new query string and the server component refetches.*

"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { CategoryRecord, SortMode } from "@/lib/types";

const SORTS: { value: SortMode; label: string }[] = [
  { value: "recent", label: "Recentes" },
  { value: "popular", label: "Populares" },
  { value: "viewed", label: "Mais vistos" },
  { value: "title", label: "A–Z" },
];

export function SearchFilters({ categories }: { categories: CategoryRecord[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const [q, setQ] = useState(params.get("q") ?? "");

  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  const push = useCallback(
    (next: Record<string, string>) => {
      const url = new URL(pathname, "http://local");
      const merged: Record<string, string> = {
        q: params.get("q") ?? "",
        category: params.get("category") ?? "",
        tag: params.get("tag") ?? "",
        sort: params.get("sort") ?? "recent",
        ...next,
      };
      for (const [key, value] of Object.entries(merged)) {
        if (value && !(key === "sort" && value === "recent")) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      url.searchParams.delete("page");
      startTransition(() => router.push(url.pathname + url.search));
    },
    [params, pathname, router],
  );

  return (
    <form
      className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
      onSubmit={(event) => {
        event.preventDefault();
        push({ q: q.trim() });
      }}
      role="search"
    >
      <input
        className="input flex-1"
        type="search"
        placeholder="Buscar por título, descrição ou conteúdo…"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        maxLength={120}
        aria-label="Buscar publicações"
      />

      <select
        className="input sm:w-44"
        value={params.get("category") ?? ""}
        onChange={(event) => push({ category: event.target.value })}
        aria-label="Filtrar por categoria"
      >
        <option value="">Todas as categorias</option>
        {categories.map((category) => (
          <option key={category.id} value={category.slug}>
            {category.name}
          </option>
        ))}
      </select>

      <select
        className="input sm:w-40"
        value={params.get("sort") ?? "recent"}
        onChange={(event) => push({ sort: event.target.value })}
        aria-label="Ordenar"
      >
        {SORTS.map((sort) => (
          <option key={sort.value} value={sort.value}>
            {sort.label}
          </option>
        ))}
      </select>

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Buscando…" : "Buscar"}
      </button>

      {(params.get("q") || params.get("category") || params.get("tag")) && (
        <button
          type="button"
          className="btn"
          onClick={() => push({ q: "", category: "", tag: "", sort: "recent" })}
        >
          Limpar
        </button>
      )}
    </form>
  );
}
