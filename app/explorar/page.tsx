// language: TypeScript, file: app/explorar/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import { SearchFilters } from "@/components/search-filters";
import { SkillList } from "@/components/skill-list";
import { Pagination } from "@/components/pagination";
import { SetupNotice } from "@/components/setup-notice";
import { configStatus } from "@/lib/env";
import { getCategories, listSkills, normalizeSearch } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explorar",
  description: "Busque prompts, agentes, system prompts e documentos por título, tag ou categoria.",
};

type RawSearch = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<RawSearch>;
}) {
  const config = configStatus();
  if (!config.ready) return <SetupNotice status={config} />;

  const raw = await searchParams;
  const input = normalizeSearch({
    q: first(raw.q),
    category: first(raw.category),
    tag: first(raw.tag),
    author: first(raw.author),
    sort: (first(raw.sort) as ReturnType<typeof normalizeSearch>["sort"]) ?? undefined,
    page: Number(first(raw.page)) || 1,
  });

  const [categories, result] = await Promise.all([
    getCategories(),
    listSkills(input),
  ]);

  const params: Record<string, string> = {};
  if (input.q) params.q = input.q;
  if (input.category) params.category = input.category;
  if (input.tag) params.tag = input.tag;
  if (input.author) params.author = input.author;
  if (input.sort !== "recent") params.sort = input.sort;

  return (
    <div className="shell space-y-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Explorar</h1>
        <p className="text-sm text-muted">
          {result.total} {result.total === 1 ? "recurso encontrado" : "recursos encontrados"}
          {input.q ? (
            <>
              {" "}
              para <span className="text-zinc-200">“{input.q}”</span>
            </>
          ) : null}
        </p>
      </header>

      <SearchFilters categories={categories} />

      {(input.tag || input.category || input.author) && (
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          {input.category ? <span className="badge">categoria: {input.category}</span> : null}
          {input.tag ? <span className="badge">tag: #{input.tag}</span> : null}
          {input.author ? <span className="badge">autor: @{input.author}</span> : null}
        </div>
      )}

      <SkillList
        skills={result.items}
        emptyTitle="Nada encontrado"
        emptyDescription="Ajuste a busca, a categoria ou a tag para ver outros resultados."
        emptyActionLabel="Limpar filtros"
        emptyActionHref="/explorar"
      />

      <Pagination base="/explorar" page={result.page} totalPages={result.totalPages} params={params} />
    </div>
  );
}
