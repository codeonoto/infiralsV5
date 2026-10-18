import fs from 'node:fs/promises';
import pg from 'pg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try {
  await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
 await db.query(await fs.readFile('supabase/migrations/20261016172943_member_profile_request_notification_workflow.sql','utf8'));
 await db.query('commit');console.log(JSON.stringify({status:'APPLIED',requestNotificationsReady:true}));
} catch(error) {
  await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
} finally {await db.end().catch(()=>{});}


