import fs from 'node:fs/promises';
import pg from 'pg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
 const exists=(await db.query("select to_regclass('member_profile.manual_connection_counts') present")).rows[0].present;
 if(!exists)await db.query((await fs.readFile('supabase/migrations/20261015161000_member_profile_manual_counts.sql','utf8')).replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
 const permissions=(await db.query("select has_table_privilege('anon','member_profile.manual_connection_counts','select') anon,has_table_privilege('authenticated','member_profile.manual_connection_counts','insert') member")).rows[0];
 if(permissions.anon||permissions.member)throw Error('BOUNDARY_FAILED');
 await db.query('commit');console.log(JSON.stringify({status:'APPLIED',target,manualCountsReady:true}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED'}));process.exitCode=1;}finally{await db.end().catch(()=>{});}
