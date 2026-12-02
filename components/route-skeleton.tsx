// language: TypeScript, file: components/route-skeleton.tsx, target: Next.js 15
// *Skeleton compartilhado pelas rotas de listagem (loading.tsx por segmento).*

export function RouteSkeleton() {
 return (
  <div className="shell space-y-8 py-10" role="status" aria-live="polite">
   <div className="space-y-3">
    <div className="h-8 w-64 animate-pulse rounded-lg bg-white/[0.06]" />
    <div className="h-4 w-96 max-w-full animate-pulse rounded bg-white/[0.04]" />
   </div>

   <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 6 }, (_, index) => (
     <div key={index} className="panel space-y-4 p-5">
      <div className="h-5 w-4/5 animate-pulse rounded bg-white/[0.07]" />
      <div className="h-3 w-full animate-pulse rounded bg-white/[0.04]" />
      <div className="h-3 w-2/3 animate-pulse rounded bg-white/[0.04]" />
      <div className="flex gap-2 pt-2">
       <div className="h-5 w-16 animate-pulse rounded bg-white/[0.05]" />
       <div className="h-5 w-12 animate-pulse rounded bg-white/[0.05]" />
      </div>
     </div>
    ))}
   </div>

   <span className="sr-only">Carregando...</span>
  </div>
 );
}
