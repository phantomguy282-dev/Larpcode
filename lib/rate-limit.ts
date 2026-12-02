// language: TypeScript, file: lib/rate-limit.ts, target: Next.js 15 / MySQL 5.5+
// *Fixed-window limiter backed by SQL so it works across Vercel serverless instances.*

import { dbExecute, dbQueryOne, type RowDataPacket } from "@/lib/db";

interface LimitRow extends RowDataPacket {
  hits: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);

  await dbExecute(
    `INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE
       hits = IF(window_start = VALUES(window_start), IF(hits < ?, hits + 1, hits), 1),
       window_start = VALUES(window_start)`,
    [bucket, windowStart, limit],
  );

  const row = await dbQueryOne<LimitRow>(
    "SELECT hits FROM rate_limits WHERE bucket = ? AND window_start = ?",
    [bucket, windowStart],
  );

  const hits = row ? Number(row.hits) : 1;
  const remaining = Math.max(0, limit - hits);
  const resetAt = windowStart.getTime() + windowMs;

  return {
    allowed: hits <= limit,
    remaining,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
  };
}

export async function enforceRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const result = await checkRateLimit(bucket, limit, windowMs);
  if (!result.allowed) {
    const error = new Error("Muitas tentativas. Aguarde alguns segundos.") as Error & {
      status?: number;
      retryAfter?: number;
    };
    error.status = 429;
    error.retryAfter = result.retryAfterSeconds;
    throw error;
  }
}
