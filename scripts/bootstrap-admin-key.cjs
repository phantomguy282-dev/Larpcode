// Gera a PRIMEIRA key de administração fora da aplicação (bootstrap).
// O texto claro é exibido uma única vez; o banco recebe apenas o sha256.
// Uso: npm run admin:key -- "Nome da key"
//
// Depois de entrar em /admin com essa key, gere uma nova key pela interface
// e revogue esta — assim o texto claro não permanece no histórico do terminal.

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const mysql = require("mysql2/promise");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("DATABASE_URL não definida e .env.local não encontrado.");
  }
  const match = fs.readFileSync(envPath, "utf8").match(/^DATABASE_URL=(.*)$/m);
  if (!match) throw new Error("DATABASE_URL ausente em .env.local.");
  return match[1].trim();
}

(async () => {
  const url = new URL(readDatabaseUrl());
  const label = (process.argv[2] || "Admin inicial").trim().slice(0, 80);
  const key = `larp_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(key).digest("hex");

  const connection = await mysql.createConnection({
    host: decodeURIComponent(url.hostname),
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    connectTimeout: 10_000,
  });

  try {
    const [result] = await connection.execute(
      "INSERT INTO admin_keys (key_hash, label, revoked) VALUES (?, ?, 0)",
      [keyHash, label],
    );
    console.log(`KEY_ID=${result.insertId}`);
    console.log(`LABEL=${label}`);
    console.log(`ADMIN_KEY=${key}`);
    console.log("Guarde esta key agora; ela não será exibida novamente.");
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error(`FALHA: ${error.message}`);
  process.exit(1);
});
