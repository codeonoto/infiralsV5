// Owner-requested editor policy only. Existing DOB values, profiles and release flags stay unchanged.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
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
const file='supabase/migrations/20261015120000_member_profile_dob_corrections.sql';
const sql=await fs.readFile(file,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
let committed=false;
try{
  await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
  const fingerprint=async()=>JSON.stringify((await db.query(`select
    (select md5(coalesce(string_agg(jsonb_build_array(owner_id,data,saved_at)::text,'' order by owner_id),'')) from member_profile.content) content,
    (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
    (select md5(coalesce(string_agg(to_jsonb(o)::text,'' order by owner_id),'')) from member_profile.overviews o) overviews,
    (select to_jsonb(r) from member_profile.release_settings r where singleton) release,
    (select proacl::text from pg_proc where oid='member_profile.save_profile(jsonb,bigint,uuid)'::regprocedure) save_permissions`)).rows[0]);
  const before=await fingerprint();
  await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
  if(await fingerprint()!==before)throw Error('MEMBER_DATA_OR_PERMISSIONS_CHANGED');
  await db.query(`create temporary table dob_policy_probe(data jsonb,dob_changes smallint not null default 0);
    create trigger probe before insert or update on dob_policy_probe for each row execute function member_profile.enforce_dob_corrections();
    insert into dob_policy_probe(data) values ('{"dob":"2000-01-01"}');
    update dob_policy_probe set data='{"dob":"2000-01-02"}';
    update dob_policy_probe set data='{"dob":"2000-01-03"}';
    update dob_policy_probe set dob_changes=0;`);
  if((await db.query('select dob_changes from dob_policy_probe')).rows[0].dob_changes!==2)throw Error('DOB_COUNTER_MISMATCH');
  await db.query('savepoint third_change');
  let denied=false;
  try{await db.query(`update dob_policy_probe set data='{"dob":"2000-01-04"}'`);}catch(error){if(error.message==='DOB_CHANGE_LIMIT_REACHED')denied=true;else throw error;}
  await db.query('rollback to savepoint third_change');
  if(!denied)throw Error('DOB_LIMIT_NOT_ENFORCED');
  await db.query('drop table dob_policy_probe');
  await db.query(mode==='--apply'?'commit':'rollback');committed=mode==='--apply';
  const evidence={date:new Date().toISOString(),status:committed?'APPLIED':'DRY_RUN_PASS',target,migration:file,sha256:createHash('sha256').update(sql).digest('hex'),maximumCorrections:2,initialEntryCounted:false,existingDobValuesProfilesRevisionsOverviewsReleaseAndSavePermissionsPreserved:true,syntheticTriggerProbePassed:true,websiteDeployment:false,githubPush:false};
  await fs.writeFile(`docs/accounts/profile/evidence/dob-corrections-db-${mode.slice(2)}-20261015.json`,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',committed,code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;}
finally{await db.end().catch(()=>{});}
