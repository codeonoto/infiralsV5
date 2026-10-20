// Creates a fresh loopback database. Never reads workspace credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { randomUUID } from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

test('onboarding DOB saves atomically, remains owner-only and survives retries', async () => {
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'infirals-onboarding-dob-'));
  const password = randomUUID();
  const postgres = new EmbeddedPostgres({ databaseDir: folder, user: 'postgres', password, port, persistent: false, initdbFlags: ['--encoding=UTF8'], postgresFlags: ['-c', 'listen_addresses=127.0.0.1'], onLog: () => {}, onError: () => {} });
  let db;
  try {
    await postgres.initialise(); await postgres.start();
    db = new pg.Client({ host: '127.0.0.1', port, user: 'postgres', password, database: 'postgres' });
    await db.connect();
    await db.query(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key);
      create table auth.identities(user_id uuid,provider text,identity_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    for (const migration of ['202610110001_account_profiles.sql', '20261016190000_account_onboarding_birthdate.sql']) {
      await db.query(await fs.readFile(new URL('../supabase/migrations/' + migration, import.meta.url), 'utf8'));
    }
    // Match the hosted internal helper's callable type, then prove that hiding
    // legacy RPC entrypoints preserves the DOB-aware definer's nested call.
    await db.query("create function public.rls_auto_enable() returns event_trigger language plpgsql security definer as $$ begin null; end $$");
    await db.query(await fs.readFile(new URL('../supabase/migrations/20261018042845_account_function_execution_hardening.sql', import.meta.url), 'utf8'));
    await db.query(await fs.readFile(new URL('../supabase/migrations/20261018051718_account_terms_revision.sql', import.meta.url), 'utf8'));
    const grants=(await db.query("select has_function_privilege('anon','public.rls_auto_enable()','EXECUTE') helper_anon,has_function_privilege('authenticated','public.rls_auto_enable()','EXECUTE') helper_member,has_function_privilege('authenticated','public.complete_account_profile(text,boolean,boolean)','EXECUTE') legacy_member,has_function_privilege('authenticated','public.complete_account_profile(text,boolean,boolean,date)','EXECUTE') current_member")).rows[0];
    assert.deepEqual(grants,{helper_anon:false,helper_member:false,legacy_member:false,current_member:true});
    const a = randomUUID(), b = randomUUID();
    await db.query('insert into auth.users values ($1),($2)', [a, b]);
    const act = async (id, sql, args = []) => {
      await db.query('begin');
      try {
        await db.query("select set_config('request.jwt.claim.sub',$1,true)", [id]);
        await db.query('set local role authenticated');
        const result = await db.query(sql, args); await db.query('commit'); return result;
      } catch (error) { await db.query('rollback'); throw error; }
    };
    const save = 'select public.complete_account_profile($1,false,true,$2::date)';
    await assert.rejects(act(a,'select public.complete_account_profile($1,false,true)',['dob_bypass']),{code:'42501'});
    for (const dob of [null, '2999-01-01', '2001-02-29', 'infinity']) {
      await assert.rejects(act(a, save, ['dob_member', dob]));
      assert.equal((await db.query('select count(*)::int as count from public.account_profiles')).rows[0].count, 0);
    }
    await act(a, save, ['dob_member', '2000-02-29']);
    assert.equal((await act(a,'select terms_version from public.account_profiles')).rows[0].terms_version,'2026-10-18');
    assert.equal((await act(a, "select to_char(date_of_birth,'YYYY-MM-DD') as dob from public.account_profiles")).rows[0].dob, '2000-02-29');
    assert.equal((await act(b, 'select * from public.account_profiles')).rowCount, 0);
    await assert.rejects(act(b, save, ['dob_member', '1999-01-01']), { code: '23505' });
    assert.equal((await db.query('select count(*)::int as count from public.account_profiles')).rows[0].count, 1);
    await act(a, save, ['other_name', '1999-01-01']);
    assert.equal((await act(a, "select username,to_char(date_of_birth,'YYYY-MM-DD') as dob from public.account_profiles")).rows[0].dob, '2000-02-29');
    await db.query('set role anon');
    await assert.rejects(db.query('select * from public.account_profiles'), { code: '42501' });
    await assert.rejects(db.query(save, ['anonymous', '2000-01-01']), { code: '42501' });
    await db.query('reset role');
  } finally {
    await db?.end(); await postgres.stop();
  }
});
