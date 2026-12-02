// language: TypeScript, file: app/api/auth/register/route.ts, target: Next.js 15 Route Handler
// *Registration is rate-limited by IP; the password hash never leaves the server.*

import { createSession, clientIpHash, hashPassword } from "@/lib/auth";
import { apiError, badRequest, jsonOk, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { insertUser, userExists } from "@/lib/queries";
import { registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const ip = await clientIpHash();
    await enforceRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);

    const input = registerSchema.parse(await readJson(request));
    if (await userExists(input.username, input.email)) {
      throw badRequest("Este usuário ou e-mail já está em uso.");
    }

    const passwordHash = await hashPassword(input.password);
    const userId = await insertUser(
      input.username,
      input.email,
      passwordHash,
      input.displayName || input.username,
    );
    await createSession(userId);

    return jsonOk(
      { ok: true, user: { id: userId, username: input.username, displayName: input.displayName || input.username } },
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}
