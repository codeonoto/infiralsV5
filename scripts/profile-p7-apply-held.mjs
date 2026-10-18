// Authorized held-off backend apply only. No public enable, onboarding rerun or deletion.
import fs from 'node:fs/promises';
import pg from 'pg';
import {profileApplyPackage} from './profile-p7-apply-package.mjs';
const target='uvyolagblkpfmagfxskg';let db,committed=false,stage='preconditions';
try {
  if(process.argv[2]!=='--apply-held')throw new Error('MODE');
  const prepared=JSON.parse(await fs.readFile('docs/accounts/profile/evidence/p7-atomic-apply-package-20261014.json','utf8'));
  const rehearsal=JSON.parse(await fs.readFile('docs/accounts/profile/evidence/p7-atomic-apply-local-20261014.json','utf8'));
  const recovery=JSON.parse(await fs.readFile('docs/accounts/profile/evidence/p7-preapply-backup-recovery-20261014.json','utf8'));
  const bundle=await profileApplyPackage();
  if(prepared.bundleSha256!==bundle.sha256||rehearsal.status!=='PASS'||rehearsal.bundleSha256!==bundle.sha256||recovery.status!=='PASS')throw new Error('PRECONDITION');
  const env=await fs.readFile('.env.local','utf8');const rows=[...env.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];if(rows.length!==1)throw new Error('CONFIG');
  let value=rows[0][1].trim();if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);
  const url=new URL(value);if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username.endsWith('.'+target))||url.hostname==='db.'+target+'.supabase.co'))throw new Error('TARGET');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
  db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:60000});await db.connect();
  stage='target-baseline';await db.query("begin;set timezone='UTC';");
  if((await db.query("select to_regnamespace('member_profile') is not null present")).rows[0].present)throw new Error('ALREADY_APPLIED');
  const before=(await db.query("select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(p)::text),'' order by md5(row_to_json(p)::text)),'')) fingerprint from public.account_profiles p")).rows[0];
  if(before.rows!==recovery.checks['public.account_profiles'].rows||before.fingerprint!==recovery.checks['public.account_profiles'].fingerprint)throw new Error('ONBOARDING_DRIFT');
  // Keep all artifact DDL uncommitted until preserved onboarding + independent hold checks pass.
  stage='artifact-ddl';await db.query(bundle.sql.replace(/^BEGIN;\s*/i,'').replace(/COMMIT;\s*$/i,''));
  const hold=(await db.query('select enabled,maintenance_enabled from member_profile.release_settings')).rows[0];if(hold.enabled||hold.maintenance_enabled)throw new Error('HOLD');
  const after=(await db.query("select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(p)::text),'' order by md5(row_to_json(p)::text)),'')) fingerprint from public.account_profiles p")).rows[0];if(JSON.stringify(before)!==JSON.stringify(after))throw new Error('ONBOARDING_CHANGED');
  const publicProbe=await db.query("set local role anon;select public.get_member_overview('p7_held_probe') result;reset role;");if(publicProbe[1].rows[0].result!==null)throw new Error('PUBLIC_OPEN');
  stage='ledger';const columns=(await db.query("select column_name from information_schema.columns where table_schema='supabase_migrations' and table_name='schema_migrations'")).rows.map(r=>r.column_name);
  if(!['version','name','statements'].every(c=>columns.includes(c)))throw new Error('LEDGER_SCHEMA');
  // Record the explicitly confirmed SQL-editor onboarding baseline as history
  // only. Its SQL is NEVER executed; otherwise a later CLI push might replay it.
  await db.query("insert into supabase_migrations.schema_migrations(version,name,statements) values('202610110001','account_profiles',null) on conflict(version) do nothing");
  for(const artifact of bundle.artifacts){const version=artifact.file.split('_')[0];await db.query('insert into supabase_migrations.schema_migrations(version,name,statements) values($1,$2,$3)',[version,artifact.file.slice(15,-4),[await fs.readFile('supabase/migrations/'+artifact.file,'utf8')]]);}
  await db.query('commit');committed=true;
  await fs.writeFile('docs/accounts/profile/evidence/p7-hosted-held-apply-20261014.json',JSON.stringify({date:'2026-10-14',status:'PASS',scope:'Authorized exact-target backend apply in one transaction, release and maintenance OFF; no deployment/public launch',target,bundleSha256:bundle.sha256,artifacts:bundle.artifacts,releaseHold:hold,onboardingPreserved:before,publicProbe:null,migrationLedgerRecorded:true,onboardingBaselineHistory:'Recorded already-applied 202610110001 as history only; no SQL rerun',paidServices:false,realDataDeleted:false,backup:'p7-preapply-backup-recovery-20261014.json'},null,2)+'\n');
  console.log('PASS hosted atomic apply; release/maintenance remain OFF; onboarding preserved; no website deployment.');
} catch(error) {if(db&&!committed)await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',stage,committed,code:/^[A-Z_0-9]+$/.test(error.code||error.message)?error.code||error.message:'WITHHELD',safeDiagnostic:error.message?.match(/(?:must be owner of|permission denied for) (?:function|schema|table|relation) [a-zA-Z0-9_.]+/)?.[0]}));process.exitCode=1;}
finally {await db?.end().catch(()=>{});}
