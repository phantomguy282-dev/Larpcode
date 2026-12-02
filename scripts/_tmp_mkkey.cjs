const fs = require("fs"), mysql = require("mysql2/promise"), bcrypt = require("bcryptjs"), crypto = require("crypto");
const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const url = new URL(env.DATABASE_URL);
(async () => {
  const plain = "LARP-TEST-" + crypto.randomBytes(12).toString("hex").toUpperCase();
  const hash = await bcrypt.hash(plain, 12);
  const p = mysql.createPool({ host: url.hostname, port: +url.port || 3306, user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: url.pathname.slice(1), timezone: "Z", connectionLimit: 1 });
  const [r] = await p.query("INSERT INTO admin_keys (key_hash, label, created_by, revoked, created_at) VALUES (?, 'tmp-test-login', NULL, 0, UTC_TIMESTAMP())", [hash]);
  console.log(JSON.stringify({ id: r.insertId, plain }));
  await p.end();
})();
