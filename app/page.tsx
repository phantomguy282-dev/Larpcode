// language: TypeScript, file: app/page.tsx, target: Next.js 15
import Image from "next/image";
import Link from "next/link";
import { Flame, Sparkles, Users } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { SkillList } from "@/components/skill-list";
import { SkillCard } from "@/components/skill-card";
import { SetupNotice } from "@/components/setup-notice";
import { configStatus } from "@/lib/env";
import { getCategories, getPopularTags, listSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const config = configStatus();
  if (!config.ready) return <SetupNotice status={config} />;

  const [recent, popular, categories, tags] = await Promise.all([
    listSkills({ sort: "recent", perPage: 6 }),
    listSkills({ sort: "popular", perPage: 3 }),
    getCategories(),
    getPopularTags(14),
  ]);

  return (
    <div className="shell space-y-16 py-12 sm:py-16">
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-900/60 px-6 py-14 sm:py-20">
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-white/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col items-center text-center">
          <Image
            src="/larpcode_simbol.png"
            alt="larpcode"
            width={644}
            height={803}
            priority
            className="h-48 w-auto max-w-full object-contain drop-shadow-[0_10px_45px_rgba(255,255,255,0.08)] sm:h-64"
          />
          <Link href="/explorar" className="btn btn-primary mt-8 px-8 py-3 text-base">
            Explorar
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-100">
              <Sparkles size={17} className="text-zinc-300" /> Publicados recentemente
            </h2>
            <p className="mt-1 text-sm text-muted">O que a comunidade acabou de abrir na mesa.</p>
          </div>
          <Link href="/explorar?sort=recent" className="text-sm text-zinc-400 hover:text-zinc-300">
            ver tudo
          </Link>
        </div>
        <SkillList
          skills={recent.items}
          emptyTitle="O acervo está vazio"
          emptyDescription="Seja o primeiro a publicar um prompt, agente ou documento."
          emptyActionLabel="Publicar agora"
          emptyActionHref="/publicar"
        />
      </section>

      {popular.items.length > 0 ? (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-100">
                <Flame size={17} className="text-zinc-300" /> Em alta
              </h2>
              <p className="mt-1 text-sm text-muted">Os recursos mais favoritados da plataforma.</p>
            </div>
            <Link href="/explorar?sort=popular" className="text-sm text-zinc-400 hover:text-zinc-300">
              ver tudo
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.items.map((skill) => (
              <SkillCard key={skill.id} skill={skill} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="mb-4 text-xl font-semibold text-zinc-100">Categorias</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={`/explorar?category=${category.slug}`}
                className="panel flex items-start gap-3 p-4 transition hover:border-white/40 hover:bg-ink-750"
              >
                <CategoryIcon name={category.icon} className="text-zinc-300" size={20} />
                <span className="min-w-0">
                  <span className="block font-medium text-zinc-100">{category.name}</span>
                  <span className="mt-1 block line-clamp-2 text-xs text-muted">
                    {category.description}
                  </span>
                </span>
              </Link>
            ))}
          </div>
          <Link href="/categorias" className="mt-4 inline-block text-sm text-zinc-400 hover:text-zinc-300">
            ver todas as categorias
          </Link>
        </div>

        <div>
          <h2 className="mb-4 text-xl font-semibold text-zinc-100">Tags populares</h2>
          <div className="panel flex flex-wrap gap-2 p-4">
            {tags.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma tag ainda.</p>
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
          <div className="panel mt-4 flex items-start gap-3 p-4">
            <Users size={17} className="mt-0.5 text-zinc-300" />
            <p className="text-sm text-muted">
              Conteúdo aberto e sem paywall: explore, favorite e acompanhe o que a comunidade está
              construindo.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
