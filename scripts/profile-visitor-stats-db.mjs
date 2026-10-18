// Narrow owner-authorized projection update; never deploys or changes member inputs.
import fs from 'node:fs/promises';
import pg from 'pg';
const mode=process.argv[2];
if(!['--check','--apply'].includes(mode))throw Error('MODE_REQUIRED');
const target='uvyolagblkpfmagfxskg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
 const fingerprint=async()=>JSON.stringify((await db.query(`select
 (select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) from member_profile.content c) content,
 (select md5(coalesce(string_agg(to_jsonb(l)::text,'' order by owner_id,id),'')) from member_profile.library l) library,
 (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
 (select to_jsonb(r) from member_profile.release_settings r where singleton) release`)).rows[0]);
 const before=await fingerprint();
 const sql=await fs.readFile('supabase/migrations/20261015100000_member_profile_public_game_statistics.sql','utf8');
 await db.query(sql.replace(/\bbegin;\s*/,'').replace(/commit;\s*$/,''));
 if(await fingerprint()!==before)throw Error('MEMBER_INPUT_CHANGED');
 const rows=(await db.query(`select o.dto->'gameActivities' as activity,
 (select count(*)::int from member_profile.library l where l.owner_id=o.owner_id) expected
 from member_profile.overviews o`)).rows;
 for(const row of rows){
   if(!row.activity.available||row.activity.records.length!==row.expected)throw Error('METRIC_COUNT_MISMATCH');
   for(const record of row.activity.records)if(Object.keys(record).sort().join(',')!=='category,completion,gameId,hours,title')throw Error('PROJECTION_ALLOWLIST_MISMATCH');
 }
 await db.query(mode==='--apply'?'commit':'rollback');
 const evidence={date:new Date().toISOString(),status:mode==='--apply'?'APPLIED':'DRY_RUN_PASS',target,verifiedProfiles:rows.length,memberInputsAndRevisionsPreserved:true,publicMetricFields:['gameId','title','category','hours','completion'],websiteDeployment:false,githubPush:false};
 await fs.writeFile(`docs/accounts/profile/evidence/visitor-statistics-db-${mode.slice(2)}-20261015.json`,JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;}
finally{await db.end().catch(()=>{});}
