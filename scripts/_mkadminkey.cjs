const fs = require("fs"), path = require("path");
const mysql = require("mysql2/promise");
const crypto = require("crypto");
const env = {};
for (const line of fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const url = new URL(env.DATABASE_URL);
(async () => {
  const pool = mysql.createPool({ host: url.hostname, port: Number(url.port||3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: url.pathname.slice(1), timezone: "Z" });
  const raw = "adminkey_" + crypto.randomBytes(24).toString("hex");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  const [r] = await pool.execute("INSERT INTO admin_keys (label, key_hash, active) VALUES (?, ?, 1)", ["test-admin-login", hash]);
  console.log(JSON.stringify({ ok: true, id: r.insertId, key: raw }));
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
