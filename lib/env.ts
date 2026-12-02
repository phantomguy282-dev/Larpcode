// language: TypeScript, file: lib/env.ts, target: Next.js 15 (server)
// *Env is read lazily so `next build` can compile pages without a live database.*

import { z } from "zod";

/** Literal template tokens must never reach the MySQL driver — they cause ENOTFOUND HOST. */
const PLACEHOLDERS = new Set([
  "usuario",
  "senha",
  "host",
  "banco",
  "senha_do_painel",
  "gere_com_openssl_rand_base64_48",
  "change_me",
  "changeme",
  "your_password",
  "xxx",
]);

function isPlaceholder(value: string): boolean {
  return PLACEHOLDERS.has(value.trim().toLowerCase());
}

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL é obrigatório (mysql://usuario:senha@host:3306/banco)")
    .refine((value) => {
      try {
        const url = new URL(value);
        return (
          url.protocol === "mysql:" &&
          url.password.length > 0 &&
          !isPlaceholder(url.hostname) &&
          !isPlaceholder(url.username) &&
          !isPlaceholder(url.password) &&
          !isPlaceholder(url.pathname.replace(/^\//, ""))
        );
      } catch {
        return false;
      }
    }, "DATABASE_URL ainda contém valores de exemplo: substitua USUARIO, SENHA, HOST e BANCO pelos dados reais do provedor"),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET precisa ter ao menos 16 caracteres")
    .refine(
      (value) => !isPlaceholder(value),
      "AUTH_SECRET ainda é o valor de exemplo: gere com openssl rand -base64 48",
    ),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Configuração inválida: ${details}`);
  }
  cached = parsed.data;
  return cached;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export interface ConfigStatus {
  ready: boolean;
  missing: string[];
  details: string[];
}

/**
 * Non-throwing config probe for public server components. `getEnv()` still throws
 * so write paths and auth operations never proceed with half-configured state.
 */
export function configStatus(): ConfigStatus {
  const parsed = envSchema.safeParse(process.env);
  if (parsed.success) {
    cached = parsed.data;
    return { ready: true, missing: [], details: [] };
  }
  const issues = parsed.error.issues.map((issue) => ({
    key: String(issue.path[0] ?? "?"),
    message: issue.message,
  }));
  return {
    ready: false,
    missing: [...new Set(issues.map((issue) => issue.key))],
    details: issues.map((issue) => `${issue.key}: ${issue.message}`),
  };
}

export function isConfigured(): boolean {
  return configStatus().ready;
}
