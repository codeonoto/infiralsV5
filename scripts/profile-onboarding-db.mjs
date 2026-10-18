// Apply only the reviewed private onboarding DOB migration; no member writes.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import pg from 'pg';

const mode = process.argv[2];
if (!['--check', '--apply'].includes(mode)) throw Error('MODE_REQUIRED');
const target = 'uvyolagblkpfmagfxskg';
const source = await fs.readFile('.env.local', 'utf8');
const env = Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([, key, value]) => [key, value.trim().replace(/^(['"])(.*)\1$/, '$2')]));
const url = new URL(env.PROFILE_RELEASE_DATABASE_URL);
if (env.NEXT_PUBLIC_SUPABASE_URL !== `https://${target}.supabase.co` || !((url.hostname.endsWith('.pooler.supabase.com') && url.username === `postgres.${target}`) || url.hostname === `db.${target}.supabase.co`)) throw Error('TARGET_MISMATCH');
for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
const file = 'supabase/migrations/20261016190000_account_onboarding_birthdate.sql';
const sql = await fs.readFile(file, 'utf8');
const ca = await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE, 'utf8');
const db = new pg.Client({ connectionString: url.toString(), ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10000, statement_timeout: 15000 });
let committed = false;
try {
  await db.connect(); await db.query('begin'); await db.query("set local lock_timeout='5s'");
  const state = (await db.query(`select
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='account_profiles' and column_name='date_of_birth') as column_ready,
    to_regprocedure('public.complete_account_profile(text,boolean,boolean,date)') is not null as function_ready`)).rows[0];
  if (state.column_ready !== state.function_ready) throw Error('PARTIAL_ONBOARDING_SCHEMA');
  const fingerprint = async () => JSON.stringify((await db.query(`select
    (select md5(coalesce(string_agg((to_jsonb(a)-'date_of_birth')::text,'' order by user_id),'')) from public.account_profiles a) accounts,
    (select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) from member_profile.content c) content,
    (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
    (select md5(coalesce(string_agg(to_jsonb(o)::text,'' order by owner_id),'')) from member_profile.overviews o) overviews,
    (select to_jsonb(r) from member_profile.release_settings r where singleton) release`)).rows[0]);
  const before = await fingerprint();
  if (!state.column_ready) await db.query(sql.replace(/^begin;\s*/, '').replace(/commit;\s*$/, ''));
  if (await fingerprint() !== before) throw Error('EXISTING_DATA_CHANGED');
  const permissions = (await db.query(`select
    has_function_privilege('authenticated','public.complete_account_profile(text,boolean,boolean,date)','execute') as member_allowed,
    has_function_privilege('anon','public.complete_account_profile(text,boolean,boolean,date)','execute') as anonymous_allowed,
    (select relrowsecurity from pg_class where oid='public.account_profiles'::regclass) as rls_enabled`)).rows[0];
  if (!permissions.member_allowed || permissions.anonymous_allowed || !permissions.rls_enabled) throw Error('ONBOARDING_PERMISSIONS_INVALID');
  await db.query(mode === '--apply' ? 'commit' : 'rollback'); committed = mode === '--apply';
  const evidence = { date: new Date().toISOString(), status: committed ? state.column_ready ? 'ALREADY_ENABLED' : 'APPLIED' : 'DRY_RUN_PASS', target, migration: file, sha256: createHash('sha256').update(sql).digest('hex'), existingAccountsProfilesAndReleasePreserved: true, permissions, websiteDeployment: false, githubPush: false };
  await fs.writeFile(`docs/accounts/profile/evidence/onboarding-dob-db-${mode.slice(2)}-20261017.json`, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} catch (error) {
  await db.query('rollback').catch(() => {});
  console.error(JSON.stringify({ status: 'FAIL', committed, code: error.code ?? 'FAILED', message: /^[A-Z_]+$/.test(error.message) ? error.message : 'Diagnostic withheld' })); process.exitCode = 1;
} finally { await db.end().catch(() => {}); }
