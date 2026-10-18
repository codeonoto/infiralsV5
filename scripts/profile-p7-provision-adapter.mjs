// Authorized role provisioning, release stays off. Secrets written only ignored env.
import fs from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import pg from 'pg';
const target='uvyolagblkpfmagfxskg',role='member_profile_adapter';let admin,probe,committed=false;
try {
  const original=await fs.readFile('.env.local','utf8');
  const valueFor=name=>{const rows=[...original.matchAll(new RegExp('^\\s*'+name+'\\s*=\\s*(.*)$','gm'))];if(rows.length>1)throw new Error('DUPLICATE_CONFIG');let value=rows[0]?.[1].trim()||'';if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);return value;};
  if(valueFor('MEMBER_PROFILE_DATABASE_URL'))throw new Error('PRESERVE_EXISTING_RUNTIME_CONFIG');
  const setup=new URL(valueFor('PROFILE_RELEASE_DATABASE_URL'));
  if(!setup.hostname.endsWith('.pooler.supabase.com')||!setup.username.endsWith('.'+target))throw new Error('REVIEWED_SESSION_POOLER_REQUIRED');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])setup.searchParams.delete(key);
  const certificate=await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8');
  const options={ssl:{ca:certificate,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:10000};
  admin=new pg.Client({connectionString:setup.toString(),...options});await admin.connect();await admin.query('begin');
  if((await admin.query('select exists(select 1 from pg_roles where rolname=$1) present',[role])).rows[0].present)throw new Error('ROLE_EXISTS_NO_ROTATION');
  const hold=(await admin.query('select enabled,maintenance_enabled from member_profile.release_settings')).rows[0];if(hold.enabled||hold.maintenance_enabled)throw new Error('RELEASE_MUST_BE_HELD');
  const password=randomBytes(32).toString('hex');
  await admin.query(`create role ${role} login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls password '${password}';grant authenticated,service_role to ${role};`);
  if(await fs.readFile('.env.local','utf8')!==original)throw new Error('ENV_CHANGED');
  await admin.query('commit');committed=true;
  const runtime=new URL(setup);runtime.username=role+'.'+target;runtime.password=password;
  probe=new pg.Client({connectionString:runtime.toString(),...options});await probe.connect();
  const permissions=(await probe.query("select current_user rolname,(select rolsuper from pg_roles where rolname=current_user) superuser,(select rolinherit from pg_roles where rolname=current_user) inherit,(select rolbypassrls from pg_roles where rolname=current_user) bypassrls,has_table_privilege(current_user,'public.account_profiles','select') implicit_onboarding_read")).rows[0];
  if(permissions.superuser||permissions.inherit||permissions.bypassrls||permissions.implicit_onboarding_read)throw new Error('ROLE_BOUNDARY');
  await probe.query("begin;set local role authenticated;select count(*) from public.account_profiles;rollback;");
  const publicRead=await probe.query("begin;set local role service_role;select public.get_member_overview('p7_adapter_probe') result;rollback;");if(publicRead[2].rows[0].result!==null)throw new Error('PUBLIC_HOLD');
  let updated=original;
  for(const [name,value] of [['MEMBER_PROFILE_DATABASE_URL',runtime.toString()],['MEMBER_PROFILE_DATABASE_CA_FILE','output/qa/p7-release/supabase-root-ca.crt']]){
    const pattern=new RegExp('^\\s*'+name+'\\s*=.*$','m');updated=pattern.test(updated)?updated.replace(pattern,name+'='+JSON.stringify(value)):updated.trimEnd()+'\n'+name+'='+JSON.stringify(value)+'\n';
  }
  if(await fs.readFile('.env.local','utf8')!==original)throw new Error('ENV_CHANGED_AFTER_COMMIT');
  await fs.writeFile('.env.local',updated);
  await fs.writeFile('docs/accounts/profile/evidence/p7-hosted-adapter-20261014.json',JSON.stringify({date:'2026-10-14',status:'PASS',scope:'Real restricted session-pooler login, strict CA TLS; credentials ignored env only',target,permissions,authenticatedRoleSwitch:true,serviceRoleSwitch:true,publicProjectionWhileHeld:null,releaseHold:hold,credentialExposed:false,adminRuntimeUsed:false,websiteDeployment:false},null,2)+'\n');console.log('PASS restricted hosted adapter; release remains OFF; secret retained only in ignored env.');
}catch(error){if(admin&&!committed)await admin.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',committed,code:/^[A-Z_0-9]+$/.test(error.code||error.message)?error.code||error.message:'WITHHELD'}));process.exitCode=1;}
finally{await probe?.end().catch(()=>{});await admin?.end().catch(()=>{});}
