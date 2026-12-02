"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

export function LogoutButton() {
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/";
    } catch {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-100 disabled:opacity-50"
      aria-label="Sair da conta"
      title="Sair"
    >
      <LogOut className="h-4 w-4" aria-hidden />
      <span className="hidden sm:inline">{pending ? "Saindo…" : "Sair"}</span>
    </button>
  );
}
