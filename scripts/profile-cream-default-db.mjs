// Explicitly authorized, target-checked default-only update. No account backfill.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import pg from 'pg';

const mode=process.argv[2];
if(!['--check','--apply'].includes(mode))throw Error('MODE_REQUIRED');
const target='uvyolagblkpfmagfxskg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const file='supabase/migrations/20261017202000_member_profile_cream_default.sql';
const sql=await fs.readFile(file,'utf8');
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
let committed=false;
const definition=async()=>(await db.query("select prosrc body,pg_get_functiondef(oid) definition from pg_proc where oid='member_profile.initialize_account_profile()'::regprocedure")).rows[0];
const desiredBody=sql.match(/as \$\$([\s\S]*?)\$\$;/)[1].trim();
try {
  await db.connect();await db.query('begin isolation level repeatable read');await db.query("set local lock_timeout='5s'");
  const original=await definition();
  const enabled=original.body.trim()===desiredBody;
  if(!enabled&&original.body.replaceAll("'#AABBCC'","'#F1F1ED'").replaceAll("'#112233'","'#F9EDBD'").trim()!==desiredBody)throw Error('UNEXPECTED_FUNCTION_REVIEW_REQUIRED');
  const fingerprint=async()=>{
    const tables=['public.account_profiles','member_profile.content','member_profile.state','member_profile.overviews','member_profile.library','member_profile.assets','member_profile.preferences','member_profile.release_settings'];
    const hashes=[];
    for(const table of tables)hashes.push((await db.query(`select md5(coalesce(string_agg(value,'' order by value),'')) hash from (select to_jsonb(t)::text value from ${table} t) rows`)).rows[0].hash);
    return JSON.stringify(hashes);
  };
  const before=await fingerprint();
  if(!enabled) {
    await fs.writeFile('docs/accounts/profile/evidence/cream-default-function-before-20261017.sql',original.definition);
    await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
  }
  const checks={
    creamDefault:(await definition()).body.trim()===desiredBody,
    existingDataAndReleaseSettingsPreserved:before===await fingerprint(),
    initializationTriggerEnabled:(await db.query("select exists(select 1 from pg_trigger where tgrelid='public.account_profiles'::regclass and tgname='member_initialize_account_profile' and tgenabled='O' and not tgisinternal) value")).rows[0].value,
    triggerNotPublic:(await db.query("select not has_function_privilege('anon','member_profile.initialize_account_profile()','execute') and not has_function_privilege('authenticated','member_profile.initialize_account_profile()','execute') value")).rows[0].value,
  };
  if(!Object.values(checks).every(Boolean))throw Error('VERIFICATION_FAILED');
  await db.query(mode==='--apply'?'commit':'rollback');committed=mode==='--apply';
  if(committed&&(await definition()).body.trim()!==desiredBody)throw Error('POST_COMMIT_VERIFICATION_FAILED');
  const evidence={date:new Date().toISOString(),target,status:committed?enabled?'ALREADY_APPLIED':'APPLIED':'DRY_RUN_PASS',migration:file,sha256:createHash('sha256').update(sql).digest('hex'),checks,verifiedAfterCommit:committed,existingProfilesModified:false,websiteDeployment:false,githubPush:false};
  await fs.writeFile(`docs/accounts/profile/evidence/cream-default-db-${mode.slice(2)}-20261017.json`,JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify(evidence));
}catch(error){
  await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',committed,code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
}finally{await db.end().catch(()=>{});}
