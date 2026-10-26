// A short, reversible upload pause shared by both hosts through the existing budget.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import pg from 'pg';
const mode=process.argv[2];
if(!['status','pause','resume'].includes(mode))throw Error('Expected status, pause or resume');
const env=parseEnv(readFileSync('.env.local','utf8'));
const ca=env.MEMBER_PROFILE_DATABASE_CA_PEM?.replaceAll('\\n','\n')||readFileSync(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(!url.hostname.endsWith('.pooler.supabase.com'))throw Error('Unexpected database host');
for(const name of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(name);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:15000});
const record='output/oracle-migration-20261026/media-write-pause.json';
try {
  await db.connect();
  await db.query(mode==='status'?'begin read only':'begin');
  const budget=(await db.query('select storage_global_bytes::text as value from member_profile.budgets where singleton'+(mode==='status'?'':' for update'))).rows[0];
  if(!budget||!/^\d+$/.test(budget.value))throw Error('Budget missing');
  if(mode==='pause') {
    if(existsSync(record)&&!JSON.parse(readFileSync(record,'utf8')).resumedAt)throw Error('Pause already recorded; use status or resume');
    if(BigInt(budget.value)<=1n)throw Error('Upload budget already paused');
    writeFileSync(record,JSON.stringify({pausedAt:new Date().toISOString(),originalBudget:budget.value,pauseBudget:'1'},null,2));
    await db.query('update member_profile.budgets set storage_global_bytes=1 where singleton');
  }
  if(mode==='resume') {
    const saved=JSON.parse(readFileSync(record,'utf8'));
    if(!/^\d+$/.test(saved.originalBudget)||BigInt(saved.originalBudget)<=1n)throw Error('Restore budget invalid');
    if(budget.value!==saved.pauseBudget&&budget.value!==saved.originalBudget)throw Error('Budget changed independently; refusing overwrite');
    await db.query('update member_profile.budgets set storage_global_bytes=$1 where singleton',[saved.originalBudget]);
  }
  const active=(await db.query("select count(*)::int as count from member_profile.assets where status in ('staged','processing') and staged_at>now()-interval '5 minutes'")).rows[0];
  await db.query('commit');
  if(mode==='resume') {
    const saved=JSON.parse(readFileSync(record,'utf8'));saved.resumedAt=new Date().toISOString();writeFileSync(record,JSON.stringify(saved,null,2));
  }
  console.log(JSON.stringify({mode,uploadsPaused:mode==='pause'||(mode==='status'&&budget.value==='1'),recentInFlight:active.count}));
} catch(error) {await db.query('rollback').catch(()=>{});throw error;}
finally {await db.end();}
