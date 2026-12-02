// language: TypeScript, file: lib/auth.ts, target: Next.js 15 App Router
// *Signed JWT lives in an httpOnly cookie; the opaque session id is stored server-side.*

import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { dbExecute, dbQueryOne, type RowDataPacket } from "@/lib/db";
import { getEnv, isProduction } from "@/lib/env";
import type { SessionUser } from "@/lib/types";

const COOKIE_NAME = "larpcode_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface SessionRow extends RowDataPacket {
  user_id: number;
  username: string;
  email: string;
  role: SessionUser["role"];
  display_name: string;
  avatar_url: string | null;
  expires_at: Date | string;
  revoked: number;
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status = 401,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getEnv().AUTH_SECRET);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: number): Promise<void> {
  const sessionId = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await dbExecute(
    "INSERT INTO sessions (id, user_id, expires_at, revoked) VALUES (?, ?, ?, 0)",
    [sessionId, userId, expiresAt],
  );

  const token = await new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(secretKey());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  let sessionId: string;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sid !== "string") return null;
    sessionId = payload.sid;
  } catch {
    return null;
  }

  const row = await dbQueryOne<SessionRow>(
    `SELECT s.user_id, s.expires_at, s.revoked, u.username, u.email, u.role,
            COALESCE(p.display_name, u.username) AS display_name,
            p.avatar_url
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
      WHERE s.id = ?
      LIMIT 1`,
    [sessionId],
  );

  if (!row || row.revoked) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  return {
    id: Number(row.user_id),
    username: row.username,
    email: row.email,
    role: row.role,
    displayName: row.display_name || row.username,
    avatarUrl: row.avatar_url ?? null,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Entre na sua conta para continuar.", 401);
  return user;
}

export async function requireOwner(userId: number): Promise<SessionUser> {
  const user = await requireUser();
  if (user.id !== userId && user.role !== "admin") {
    throw new AuthError("Você não tem permissão para alterar este recurso.", 403);
  }
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
      if (typeof payload.sid === "string") {
        await dbExecute("UPDATE sessions SET revoked = 1 WHERE id = ?", [payload.sid]);
      }
    } catch {
      // Token inválido: apenas removemos o cookie.
    }
  }
  store.delete(COOKIE_NAME);
}

/** Same salted digest used by the login ban check, reusable for an arbitrary IP typed by an admin. */
export function hashIpAddress(ip: string): string {
  // Missing secret must not crash rate-limited routes; use a stable process fallback.
  const salt = process.env.AUTH_SECRET || "larpcode-rate-limit-fallback";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export async function clientIpHash(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = list.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "local";
  return hashIpAddress(ip);
}

export async function clientUserAgent(): Promise<string> {
  const list = await headers();
  return (list.get("user-agent") ?? "").slice(0, 300);
}

/* ══════════════════════════════════════════════════════════════════════════
   ADMIN — key própria, sessão normal, papel verificado
   ══════════════════════════════════════════════════════════════════════════ */

export function hashAdminKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

interface AdminKeyRow extends RowDataPacket {
  id: number;
  label: string;
  revoked: number;
}

/** Key válida = hash presente em admin_keys e não revogada. Texto claro nunca é guardado. */
export async function verifyAdminKey(key: string): Promise<AdminKeyRow | null> {
  const trimmed = key.trim();
  if (!trimmed) return null;
  const row = await dbQueryOne<AdminKeyRow>(
    "SELECT id, label, revoked FROM admin_keys WHERE key_hash = ? AND revoked = 0 LIMIT 1",
    [hashAdminKey(trimmed)],
  );
  return row ?? null;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new AuthError("Área restrita à administração.", 403);
  }
  return user;
}

interface BanRow extends RowDataPacket {
  id: number;
  reason: string;
  expires_at: Date | string | null;
}

/** Ban ativo para o IP atual (hash). Devolve o registro para que a rota mostre motivo/prazo. */
export async function activeIpBan(): Promise<BanRow | null> {
  const ipHash = await clientIpHash();
  const row = await dbQueryOne<BanRow>(
    `SELECT id, reason, expires_at
       FROM ip_bans
      WHERE ip_hash = ? AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1`,
    [ipHash],
  );
  return row ?? null;
}
