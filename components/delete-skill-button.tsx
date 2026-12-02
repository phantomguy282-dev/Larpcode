// language: TypeScript, file: components/delete-skill-button.tsx, target: Next.js 15 client
// *Owner-only UI; the API repeats the authorization check server-side.*

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteSkillButton({ slug }: { slug: string }) {
 const router = useRouter();
 const [pending, setPending] = useState(false);
 const [error, setError] = useState<string | null>(null);

 async function remove() {
  if (!window.confirm("Excluir esta publicação? Esta ação não pode ser desfeita.")) return;
  setPending(true);
  setError(null);
  try {
   const response = await fetch(`/api/skills/${slug}`, { method: "DELETE" });
   if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Falha ao excluir.");
   }
   router.push("/explorar");
  } catch (cause) {
   setError(cause instanceof Error ? cause.message : "Falha ao excluir.");
   setPending(false);
  }
 }

 return (
  <div className="flex flex-col items-end gap-1">
   <button type="button" className="btn btn-danger" onClick={remove} disabled={pending}>
    {pending ? "Excluindo..." : "Excluir"}
   </button>
   {error ? <span className="text-xs text-red-400">{error}</span> : null}
  </div>
 );
}
