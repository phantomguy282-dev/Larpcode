// language: TypeScript, file: app/favoritos/page.tsx, target: Next.js 15
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { SkillList } from "@/components/skill-list";
import { getSessionUser } from "@/lib/auth";
import { listFavoriteSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
 title: "Favoritos",
 description: "Seus recursos salvos no larpcode.",
};

type RawSearch = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
 return Array.isArray(value) ? value[0] : value;
}

export default async function FavoritesPage({
 searchParams,
}: {
 searchParams: Promise<RawSearch>;
}) {
 const user = await getSessionUser();
 if (!user) redirect("/login?next=/favoritos");

 const raw = await searchParams;
 const page = Number(first(raw.page)) || 1;
 const result = await listFavoriteSkills(user.id, { page, perPage: 12 });

 return (
  <div className="shell space-y-6 py-10">
   <header>
    <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Favoritos</h1>
    <p className="mt-2 text-sm text-muted">
     {result.total} {result.total === 1 ? "recurso salvo" : "recursos salvos"}
    </p>
   </header>

   <SkillList
    skills={result.items}
    emptyTitle="Nenhum favorito ainda"
    emptyDescription="Favorite um recurso na página dele e ele aparece aqui."
    emptyActionLabel="Explorar acervo"
    emptyActionHref="/explorar"
   />
   <Pagination base="/favoritos" page={result.page} totalPages={result.totalPages} />
  </div>
 );
}
