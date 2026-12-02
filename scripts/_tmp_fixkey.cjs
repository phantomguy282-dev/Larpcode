const fs = require("fs"), mysql = require("mysql2/promise"), crypto = require("crypto");
const env = {};
for (const line of fs.readFileSync(".env.local","utf8").split(/\r?\n/)) { const m=/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line); if(m) env[m[1]]=m[2].replace(/^["']|["']$/g,""); }
const u = new URL(env.DATABASE_URL);
const plain = "LARP-TEST-FEDC6BB9A78BEC413E9D7E0A";
const hash = crypto.createHash("sha256").update(plain).digest("hex");
(async()=>{
  const p = mysql.createPool({host:u.hostname,port:+(u.port||3306),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.replace(/^\//,""),timezone:"Z"});
  await p.execute("UPDATE admin_keys SET key_hash=? WHERE id=11", [hash]);
  console.log("ok", hash.slice(0,12));
  await p.end();
})().catch(e=>{console.error(e.message); process.exit(1);});