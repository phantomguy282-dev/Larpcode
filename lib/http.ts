// language: TypeScript, file: lib/http.ts, target: Next.js 15 Route Handlers
// *One error shape for every API route; internal messages never leak to clients.*

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest("Corpo da requisição inválido.");
  }
}

export function badRequest(message: string): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = 400;
  return error;
}

export function notFound(message = "Não encontrado."): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = 404;
  return error;
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return jsonError(first?.message ?? "Dados inválidos.", 400, {
      fields: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  if (error instanceof AuthError) {
    return jsonError(error.message, error.status);
  }
  const candidate = error as Error & { status?: number; retryAfter?: number; code?: string };
  if (candidate?.status === 429) {
    return jsonError(candidate.message ?? "Muitas tentativas.", 429, {
      retryAfter: candidate.retryAfter,
    });
  }
  if (candidate?.status && candidate.status >= 400 && candidate.status < 500) {
    return jsonError(candidate.message ?? "Requisição inválida.", candidate.status);
  }
  if (candidate?.code === "ER_DUP_ENTRY") {
    return jsonError("Este valor já está em uso.", 409);
  }
  console.error("[larpcode api error]", error);
  return jsonError("Erro interno. Tente novamente em instantes.", 500);
}

export function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}
