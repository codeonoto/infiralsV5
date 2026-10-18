// Target-checked migration with rollback preview. Never changes account data or release gates.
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
const initialVisibility=process.argv.includes('--initial-visibility');
const file=initialVisibility?'supabase/migrations/20261017201000_member_profile_initial_visibility.sql':'supabase/migrations/20261017200000_member_profile_onboarding_overview.sql';
const sql=await fs.readFile(file,'utf8');
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
let committed=false;
try {
  await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
  const enabled=initialVisibility
    ? (await db.query("select position('set profile_revision=1' in pg_get_functiondef('member_profile.initialize_account_profile()'::regprocedure))>0 value")).rows[0].value
    : (await db.query("select exists(select 1 from pg_trigger where tgrelid='public.account_profiles'::regclass and tgname='member_initialize_account_profile' and not tgisinternal) value")).rows[0].value;
  const protectedFingerprint=async()=>JSON.stringify((await db.query(`select
    (select md5(coalesce(string_agg(to_jsonb(a)::text,'' order by user_id),'')) from public.account_profiles a) accounts,
    (select md5(coalesce(string_agg(to_jsonb(l)::text,'' order by id),'')) from member_profile.library l) library,
    (select md5(coalesce(string_agg(to_jsonb(a)::text,'' order by id),'')) from member_profile.assets a) assets,
    (select md5(coalesce(string_agg(to_jsonb(p)::text,'' order by owner_id),'')) from member_profile.preferences p) preferences,
    (select to_jsonb(r) from member_profile.release_settings r where singleton) release`)).rows[0]);
  const before=await protectedFingerprint();
  await db.query(`create temporary table onboarding_existing_content on commit drop as select c.*,a.date_of_birth from member_profile.content c join public.account_profiles a on a.user_id=c.owner_id`);
  if(!enabled)await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
  if(await protectedFingerprint()!==before)throw Error('PROTECTED_DATA_CHANGED');
  const checks=(await db.query(`select
    not exists(select 1 from onboarding_existing_content b join member_profile.content c using(owner_id)
      where (b.data-'dob') is distinct from (c.data-'dob') or b.saved_at<>c.saved_at
        or (coalesce(b.data->>'dob','')<>'' and b.data->>'dob' is distinct from c.data->>'dob')
        or (coalesce(b.data->>'dob','')='' and b.date_of_birth is not null and c.data->>'dob'<>to_char(b.date_of_birth,'YYYY-MM-DD'))
        or (to_jsonb(b)->'dob_changes') is distinct from (to_jsonb(c)->'dob_changes')) saved_profiles_preserved,
    not exists(select 1 from public.account_profiles a left join member_profile.content c on c.owner_id=a.user_id left join member_profile.overviews o on o.owner_id=a.user_id where c.owner_id is null or o.owner_id is null) all_members_provisioned,
    not exists(select 1 from member_profile.overviews where dto ?| array['dob','date_of_birth','firstName','lastName']) private_fields_absent,
    not exists(select 1 from public.account_profiles a join member_profile.content c on c.owner_id=a.user_id where a.date_of_birth is not null and coalesce(c.data->>'dob','')='') signup_dates_present_in_editor,
    not has_function_privilege('anon','member_profile.initialize_account_profile()','execute') trigger_not_public,
    (select count(*)::int from public.account_profiles a where not exists(select 1 from onboarding_existing_content c where c.owner_id=a.user_id)) initialized_profiles,
    (select count(*)::int from onboarding_existing_content where coalesce(data->>'dob','')='' and date_of_birth is not null) repaired_dates`)).rows[0];
  if(!checks.saved_profiles_preserved||!checks.all_members_provisioned||!checks.private_fields_absent||!checks.signup_dates_present_in_editor||!checks.trigger_not_public)throw Error('MIGRATION_CHECK_FAILED');
  if(initialVisibility){
    const zero=(await db.query('select count(*)::int value from member_profile.state s join member_profile.content c using(owner_id) where s.profile_revision=0')).rows[0].value;
    if(zero)throw Error('INITIAL_VISIBILITY_NOT_READY');
    checks.initial_revisions_ready=true;
    checks.reported_profile_visible=(await db.query("select public.get_member_overview('zzz') is not null value")).rows[0].value;
  }
  await db.query(mode==='--apply'?'commit':'rollback');committed=mode==='--apply';
  const evidence={date:new Date().toISOString(),status:committed?enabled?'ALREADY_ENABLED':'APPLIED':'DRY_RUN_PASS',target,migration:file,sha256:createHash('sha256').update(sql).digest('hex'),checks,accountDataAndReleaseSettingsPreserved:true,websiteDeployment:false,githubPush:false};
  await fs.writeFile(`docs/accounts/profile/evidence/onboarding-${initialVisibility?'initial-visibility':'overview'}-db-${mode.slice(2)}-20261017.json`,JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify(evidence));
}catch(error){
  await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',committed,code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
}finally{await db.end().catch(()=>{});}
