// READ ONLY: no hosted schema/role/provider mutation, no raw user values or secrets.
import fs from 'node:fs/promises';
import pg from 'pg';
const target='uvyolagblkpfmagfxskg';
let db;
try {
  const content=await fs.readFile('.env.local','utf8');
  const matches=[...content.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];
  if(matches.length!==1)throw new Error('CONFIGURATION');
  let value=matches[0][1].trim();if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);
  const url=new URL(value);
  if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username.endsWith('.'+target))||url.hostname==='db.'+target+'.supabase.co'))throw new Error('TARGET');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
  db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:10000});
  await db.connect();await db.query('begin isolation level repeatable read read only');
  const result={date:'2026-10-14',status:'PASS',scope:'Strict-CA TLS hosted read-only transaction; aggregate metadata only',target,
    inventory:(await db.query("select current_setting('server_version') version,(select count(*)::int from auth.users) auth_users,(select count(*)::int from public.account_profiles) onboarding,(select count(*)::int from storage.buckets) buckets,(select count(*)::int from storage.objects) objects,to_regnamespace('member_profile') is not null profile_schema,pg_database_size(current_database()) database_bytes")).rows[0],
    profileRoles:(await db.query("select rolname,rolsuper,rolinherit,rolbypassrls from pg_roles where rolname like 'profile_%' or rolname like 'member_profile%'")).rows,
    onboardingPermissions:(await db.query("select has_table_privilege('anon','public.account_profiles','select') anon_select,has_table_privilege('authenticated','public.account_profiles','select') member_select,has_table_privilege('authenticated','public.account_profiles','update') member_update,(select relrowsecurity from pg_class where oid='public.account_profiles'::regclass) rls")).rows[0],
    migrationHistory:[],migrationLedgerColumns:(await db.query("select column_name from information_schema.columns where table_schema='supabase_migrations' and table_name='schema_migrations' order by ordinal_position")).rows.map(r=>r.column_name)};
  if((await db.query("select to_regclass('supabase_migrations.schema_migrations') is not null present")).rows[0].present)result.migrationHistory=(await db.query('select version from supabase_migrations.schema_migrations order by version')).rows;
  await db.query('rollback');
  await fs.writeFile('docs/accounts/profile/evidence/p7-hosted-preflight-20261014.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} catch {console.error('Hosted read-only preflight failed; raw connection/provider details withheld.');process.exitCode=1;}
finally {await db?.end().catch(()=>{});}
