import { NextResponse } from "next/server";
import { AuthError, clientIpHash, createSession, hashPassword, verifyAdminKey, verifyPassword } from "@/lib/auth";
import { apiError, jsonOk, readJson } from "@/lib/http";
import { ensureAdminUserByKeyLogin, findActiveIpBan, findUserByIdentifier } from "@/lib/queries";
import { enforceRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

const AUTH_FAIL = "E-mail, usuário ou senha incorretos.";

export async function POST(request: Request) {
  try {
    const ipHash = await clientIpHash();
    await enforceRateLimit("login:" + ipHash, 10, 10 * 60_000);

    const ban = await findActiveIpBan(ipHash);
    if (ban) {
      throw new AuthError("Acesso bloqueado neste endereço de rede.", 403);
    }

    const body = await readJson(request);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new AuthError(AUTH_FAIL, 401);
    }

    const { identifier, password } = parsed.data;

    // Login unificado: usuário "admin" + senha = key de admin.
    if (identifier === "admin") {
      const adminKey = await verifyAdminKey(password);
      if (!adminKey) {
        throw new AuthError("Key de administração inválida ou revogada.", 401);
      }
      const passwordHash = await hashPassword(password);
      const userId = await ensureAdminUserByKeyLogin(passwordHash);
      await createSession(userId);
      return jsonOk({
        ok: true,
        user: { id: userId, username: "admin", role: "admin" },
      });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      await hashPassword(password);
      throw new AuthError(AUTH_FAIL, 401);
    }

    const hash = String(user.password_hash || "");
    const ok = hash ? await verifyPassword(password, hash) : false;
    if (!ok) {
      throw new AuthError(AUTH_FAIL, 401);
    }

    await createSession(Number(user.id));
    return jsonOk({
      ok: true,
      user: { id: Number(user.id), username: user.username, role: user.role },
    });
  } catch (error) {
    return apiError(error);
  }
}
