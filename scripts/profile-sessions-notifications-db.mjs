// Installs the owner-requested private session controls, notification history and defaults.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import pg from 'pg';
const mode=process.argv[2];
if (!['--check','--apply'].includes(mode)) throw Error('MODE_REQUIRED');
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg', url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co` || !((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`)) throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert']) url.searchParams.delete(key);
const sql=await fs.readFile('supabase/migrations/20261015125442_member_profile_sessions_notifications_defaults.sql','utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try {
 await db.connect(); await db.query('begin'); await db.query("set local lock_timeout='5s'");
 const fingerprint=async()=> (await db.query(`select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) content from member_profile.content c`)).rows[0].content;
 const before=await fingerprint();
 await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
 const permissions=(await db.query("select has_function_privilege('anon','member_profile.member_sessions(uuid,text)','execute') anon,has_function_privilege('authenticated','member_profile.member_sessions(uuid,text)','execute') member,has_function_privilege('service_role','member_profile.member_sessions(uuid,text)','execute') adapter")).rows[0];
 if(permissions.anon||permissions.member||!permissions.adapter||before!==await fingerprint()) throw Error('BOUNDARY_FAILED');
 await db.query(mode==='--apply'?'commit':'rollback');
 const result={status:mode==='--apply'?'APPLIED':'DRY_RUN_PASS',target,permissions,profileContentPreserved:true,migrationSHA256:createHash('sha256').update(sql).digest('hex'),deployment:false,github:false};
 await fs.mkdir('docs/accounts/profile/evidence',{recursive:true});
 await fs.writeFile(`docs/accounts/profile/evidence/sessions-notifications-db-${mode.slice(2)}-20261015.json`,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;}
finally{await db.end().catch(()=>{});}




