const fs=require("fs"), mysql=require("mysql2/promise");
const env={}; for(const line of fs.readFileSync(".env.local","utf8").split(/\r?\n/)){const m=/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line); if(m) env[m[1]]=m[2].replace(/^["']|["']$/g,"");}
const u=new URL(env.DATABASE_URL);
(async()=>{
  const p=mysql.createPool({host:u.hostname,port:+(u.port||3306),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.replace(/^\//,""),timezone:"Z"});
  // remove test users created during this session (smoke_1, user_normal, admin from key login)
  await p.execute("DELETE FROM users WHERE username IN ('smoke_1','user_normal','admin','keyadmin')");
  await p.execute("DELETE FROM admin_keys WHERE label = 'codex-test-temp'");
  // clean orphans/sessions/rate limits left over
  await p.execute("DELETE FROM sessions");
  await p.execute("DELETE FROM rate_limits");
  await p.execute("DELETE FROM favorites WHERE user_id NOT IN (SELECT id FROM users)");
  await p.execute("DELETE FROM views WHERE user_id IS NOT NULL AND user_id NOT IN (SELECT id FROM users)");
  await p.execute("DELETE FROM skills WHERE user_id NOT IN (SELECT id FROM users)");
  await p.execute("DELETE FROM profiles WHERE user_id NOT IN (SELECT id FROM users)");
  await p.execute("DELETE FROM skill_tags WHERE skill_id NOT IN (SELECT id FROM skills)");
  await p.execute("DELETE FROM skill_tags WHERE tag_id NOT IN (SELECT id FROM tags)");
  await p.execute("DELETE FROM tags WHERE id NOT IN (SELECT DISTINCT tag_id FROM skill_tags)");
  await p.execute("ALTER TABLE users AUTO_INCREMENT = 1");
  await p.execute("ALTER TABLE profiles AUTO_INCREMENT = 1");
  await p.execute("ALTER TABLE skills AUTO_INCREMENT = 1");
  await p.execute("ALTER TABLE sessions AUTO_INCREMENT = 1");
  const [tables] = await p.query("SHOW TABLES");
  const names = tables.map(r=>Object.values(r)[0]);
  const counts = {};
  for(const t of names){ const [r]=await p.query(`SELECT COUNT(*) AS c FROM \`${t}\``); counts[t]=r[0].c; }
  console.log(JSON.stringify(counts, null, 2));
  await p.end();
})().catch(e=>{console.error(e); process.exit(1);});