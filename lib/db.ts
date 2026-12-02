// language: TypeScript, file: lib/db.ts, target: Next.js 15 server / MySQL 5.5+
// *Every statement is parameterized; no string-concatenated user input reaches SQL.*
// *Shared free MySQL hosts cap max_user_connections (20 here); keep a small pool per process.*

import mysql, {
  type ExecuteValues,
  type FieldPacket,
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
import { getEnv } from "@/lib/env";

/** Acceptable bound-parameter values. Mirrors mysql2's own ExecuteValues union. */
export type SqlParam = ExecuteValues;

// Next.js dev recompila módulos a cada alteração. Sem um singleton global,
// cada recarga cria um novo pool e deixa o anterior aberto até atingir o
// limite de conexões do provedor. globalThis sobrevive ao hot reload.
declare global {
  // eslint-disable-next-line no-var
  var __larpcodeDbPool: Pool | undefined;
}

function connectionConfig() {
  const url = new URL(getEnv().DATABASE_URL);
  if (url.protocol !== "mysql:") {
    throw new Error("DATABASE_URL deve usar o protocolo mysql://");
  }
  return {
    host: decodeURIComponent(url.hostname),
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    charset: "utf8mb4",
    timezone: "Z",
    connectTimeout: 10_000,
    waitForConnections: true,
    // O provedor permite no máximo 20 conexões simultâneas por usuário.
    // Com um único pool por processo e limite baixo, sobra margem para
    // outros processos (dev, build, scripts) sem estourar o teto.
    connectionLimit: 2,
    queueLimit: 100,
    idleTimeout: 300_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 30_000,
    namedPlaceholders: false,
    multipleStatements: false,
  };
}

/**
 * O host gratuito abre a sessão em -03:00. Como o driver lê DATETIME/TIMESTAMP
 * com `timezone: "Z"`, um valor gravado às 16:35 (local) voltaria como 16:35Z,
 * três horas no futuro, e "publicado há X" ficaria errado. Fixar cada conexão
 * física em UTC mantém NOW() e a leitura no mesmo referencial.
 *
 * O evento `connection` do pool promisificado entrega a conexão *core* (não a
 * versão com Promise), por isso o callback em vez de `.catch`.
 */
type CoreConnection = {
  query: (sql: string, cb: (error: unknown) => void) => unknown;
};

export function getPool(): Pool {
  if (!globalThis.__larpcodeDbPool) {
    const pool = mysql.createPool(connectionConfig());
    pool.on("connection", (connection) => {
      (connection as unknown as CoreConnection).query(
        "SET time_zone = '+00:00'",
        () => undefined,
      );
    });
    globalThis.__larpcodeDbPool = pool;
  }
  return globalThis.__larpcodeDbPool;
}

/** True for transient host-side connection exhaustion; safe to retry a read/write once. */
function isConnectionLimitError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return (
    code === "ER_TOO_MANY_USER_CONNECTIONS" ||
    code === "ER_CON_COUNT_ERROR" ||
    code === "ER_USER_LIMIT_REACHED" ||
    code === "PROTOCOL_CONNECTION_LOST" ||
    code === "ECONNRESET"
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Serializes retries so a burst of parallel page queries cannot multiply reconnect storms. */
let retryChain: Promise<void> = Promise.resolve();

async function waitForSlot(attempt: number): Promise<void> {
  const backoff = Math.min(40 * 2 ** attempt, 640) + Math.floor(Math.random() * 25);
  const scheduled = retryChain.then(() => delay(backoff));
  retryChain = scheduled.catch(() => undefined);
  await scheduled;
}

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isConnectionLimitError(error) || attempt === 5) throw error;
      await waitForSlot(attempt);
    }
  }
  throw new Error("withRetry: unreachable");
}

export async function dbQuery<T = RowDataPacket[]>(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<T> {
  return withRetry(async () => {
    const [rows] = await getPool().query(sql, params as unknown[]);
    return rows as unknown as T;
  });
}

export async function dbQueryOne<T = RowDataPacket>(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<T | null> {
  const rows = await dbQuery<unknown[]>(sql, params);
  return (rows[0] as T | undefined) ?? null;
}

export async function dbExecute(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<ResultSetHeader> {
  return withRetry(async () => {
    const [result] = await getPool().execute<ResultSetHeader>(sql, params as ExecuteValues[]);
    return result;
  });
}

export async function withTransaction<T>(
  work: (connection: PoolConnection) => Promise<T>,
): Promise<T> {
  return withRetry(async () => {
    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      const value = await work(connection);
      await connection.commit();
      return value;
    } catch (error) {
      try {
        await connection.rollback();
      } catch {
        // A dropped connection cannot be rolled back; the failed transaction is already aborted.
      }
      throw error;
    } finally {
      connection.release();
    }
  });
}

export type { PoolConnection, ResultSetHeader, RowDataPacket, FieldPacket };
