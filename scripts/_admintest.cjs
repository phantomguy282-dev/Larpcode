const fs=require('fs'), path=require('path'), crypto=require('crypto');
const mysql=require('mysql2/promise');
const env={};
for (const line of fs.readFileSync(path.join(process.cwd(),'.env.local'),'utf8').split(/\r?\n/)) {
  const m=/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line); if(m) env[m[1]]=m[2].replace(/^["']|["']$/g,'');
}
const url=new URL(env.DATABASE_URL);
(async()=>{
  const pool=mysql.createPool({host:url.hostname,port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database:url.pathname.slice(1),timezone:'Z',connectionLimit:1});
  const rawKey = 'larp_test_' + crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const [r] = await pool.execute('INSERT INTO admin_keys (key_hash,label,revoked,created_at) VALUES (?,?,0,NOW())',[hash,'codex-test']);
  console.log(JSON.stringify({keyId:r.insertId, rawKey}));
  await pool.end();
})().catch(e=>{console.error(e); process.exit(1);});