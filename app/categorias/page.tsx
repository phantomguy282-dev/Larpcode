// language: TypeScript, file: app/categorias/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { SetupNotice } from "@/components/setup-notice";
import { configStatus } from "@/lib/env";
import { getCategories, getCategorySkillCounts, getPopularTags } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categorias",
  description: "Navegue pelos recursos de IA organizados por categoria e tags.",
};

export default async function CategoriesPage() {
  const config = configStatus();
  if (!config.ready) return <SetupNotice status={config} />;

  const [categories, tags, counts] = await Promise.all([
    getCategories(),
    getPopularTags(30),
    getCategorySkillCounts(),
  ]);

  return (
    <div className="shell space-y-10 py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Categorias</h1>
        <p className="mt-2 text-sm text-muted">
          Todo recurso publicado pertence a uma categoria. Use as tags para recortes mais finos.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/explorar?category=${category.slug}`}
            className="panel group flex flex-col gap-3 p-5 transition hover:border-white/40 hover:bg-ink-750"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-medium text-zinc-100 group-hover:text-zinc-300">
                <CategoryIcon name={category.icon} className="text-zinc-300" size={20} />
                {category.name}
              </span>
              <span className="badge shrink-0">{counts[category.id] ?? 0}</span>
            </div>
            <p className="text-sm leading-relaxed text-muted">{category.description}</p>
            <span className="mt-auto font-mono text-xs text-zinc-600">/{category.slug}</span>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-zinc-100">Todas as tags</h2>
        <div className="panel flex flex-wrap gap-2 p-5">
          {tags.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma tag publicada ainda.</p>
          ) : (
            tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/explorar?tag=${tag.slug}`}
                className="badge hover:border-white/40 hover:text-zinc-300"
              >
                #{tag.name}
                <span className="text-zinc-600">{tag.uses}</span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
