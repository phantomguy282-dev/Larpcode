// language: TypeScript, file: components/auth-form.tsx, target: Next.js 15 client
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { LogIn, UserPlus, Loader2 } from "lucide-react";

type Mode = "login" | "register";

interface AuthErrorBody {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

interface AuthSuccessBody {
  ok?: boolean;
  user?: { id: number; username: string; role?: string };
}

export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  function update(next: Partial<{ username: string; email: string; password: string; displayName: string }>) {
    if (next.username !== undefined) setUsername(next.username);
    if (next.email !== undefined) setEmail(next.email);
    if (next.password !== undefined) setPassword(next.password);
    if (next.displayName !== undefined) setDisplayName(next.displayName);
  }

  function safeNext() {
    if (!next) return mode === "login" ? "/explorar" : "/explorar";
    if (!next.startsWith("/") || next.startsWith("//")) return "/explorar";
    return next;
  }

  function describeFailure(res: Response, body: AuthErrorBody | null): string {
    const fieldErrors = body?.fieldErrors ? Object.values(body.fieldErrors).flat().filter(Boolean) : [];
    const detail = fieldErrors[0];
    const base = body?.error || (res.status === 400 ? "Dados inválidos. Confira os campos." : "Não foi possível entrar.");
    setFieldErrors(body?.fieldErrors ?? {});
    return detail ? base + " " + detail : base;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { identifier: username.trim(), password }
          : { username: username.trim(), email: email.trim(), password, displayName: displayName.trim() || undefined };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await res.json().catch(() => null)) as AuthErrorBody | AuthSuccessBody | null;
      if (!res.ok) {
        setError(describeFailure(res, (payload as AuthErrorBody | null) ?? null));
        return;
      }
      const user = (payload as AuthSuccessBody | null)?.user;
      if (mode === "login" && user?.role === "admin") {
        router.push("/admin");
        router.refresh();
        return;
      }
      router.push(safeNext());
      router.refresh();
    } catch {
      setError("Falha de rede. Verifique sua conexão e tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const identifier = username;
  const identifierLabel = mode === "login" ? "E-mail ou usuário" : "Nome de usuário";
  const identifierPlaceholder = mode === "login" ? "voce@exemplo.com ou admin" : "seu_usuario";

  return (
    <form onSubmit={submit} className="panel space-y-5 p-6 sm:p-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-100">
          {mode === "login" ? "Entrar no larpcode" : "Criar conta"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {mode === "login"
            ? "Acesse seu acervo, favoritos e publicações."
            : "Publique prompts, salve favoritos e acompanhe seu acervo."}
        </p>
      </div>

      {error ? <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p> : null}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-300">{identifierLabel}</span>
        <input
          required
          autoComplete="username"
          value={identifier}
          onChange={(e) => update({ username: e.target.value })}
          className="input"
          placeholder={identifierPlaceholder}
        />
        {fieldErrors.username || fieldErrors.identifier ? (
          <span className="mt-1 block text-xs text-rose-400">{(fieldErrors.username || fieldErrors.identifier)?.[0]}</span>
        ) : null}
        {mode === "login" ? (
          <span className="mt-1.5 block text-xs text-zinc-500">
            Conta de administração: use usuário <code className="rounded bg-white/5 px-1 py-0.5 text-zinc-300">admin</code> e a key no campo de senha.
          </span>
        ) : null}
      </label>

      {mode === "register" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-zinc-300">E-mail</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => update({ email: e.target.value })}
            className="input"
            placeholder="voce@exemplo.com"
          />
          {fieldErrors.email ? <span className="mt-1 block text-xs text-rose-400">{fieldErrors.email[0]}</span> : null}
        </label>
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-300">Senha</span>
        <input
          required
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => update({ password: e.target.value })}
          className="input"
          placeholder={mode === "login" ? "Sua senha (ou key de admin)" : "Mínimo 12 caracteres"}
        />
        {fieldErrors.password ? <span className="mt-1 block text-xs text-rose-400">{fieldErrors.password[0]}</span> : null}
      </label>

      {mode === "register" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-zinc-300">
            Nome de exibição <span className="text-zinc-600">(opcional)</span>
          </span>
          <input
            value={displayName}
            onChange={(e) => update({ displayName: e.target.value })}
            className="input"
            placeholder="Como quer aparecer"
          />
          {fieldErrors.displayName ? <span className="mt-1 block text-xs text-rose-400">{fieldErrors.displayName[0]}</span> : null}
        </label>
      ) : null}

      <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
        {mode === "login" ? "Entrar" : "Criar conta"}
      </button>

      <p className="text-center text-sm text-zinc-500">
        {mode === "login" ? (
          <>
            Não tem conta?{" "}
            <Link href={next ? `/registrar?next=${encodeURIComponent(next)}` : "/registrar"} className="text-zinc-300 hover:text-white">
              Criar conta
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{" "}
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-zinc-300 hover:text-white">
              Entrar
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
