import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const hash = text => createHash('sha256').update(text).digest('hex');
const secret = () => randomBytes(32).toString('hex');

test('age and guardian approvals, profile visibility, and withdrawal are enforced in PostgreSQL', async () => {
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const databaseDir = await mkdtemp(path.join(os.tmpdir(), 'infirals-guardian-'));
  const password = randomUUID();
  const settings = { host: '127.0.0.1', port, user: 'postgres', password, database: 'postgres' };
  const postgres = new EmbeddedPostgres({ databaseDir, user: 'postgres', password, port, persistent: false,
    initdbFlags: ['--encoding=UTF8'], postgresFlags: ['-c', 'listen_addresses=127.0.0.1'], onLog() {}, onError() {} });
  let db, wasm, started = false;
  try {
    if (process.env.INFIRALS_TEST_PGLITE_MODULE) {
      const { PGlite } = await import(pathToFileURL(process.env.INFIRALS_TEST_PGLITE_MODULE).href);
      wasm = await PGlite.create();
      db = { query: async (sql, params) => params ? wasm.query(sql, params) : (await wasm.exec(sql)).at(-1) };
    } else {
      await postgres.initialise();
      await postgres.start();
      started = true;
      db = new pg.Client(settings);
      await db.connect();
    }
    await db.query(`create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key, email text not null, raw_user_meta_data jsonb, raw_app_meta_data jsonb, banned_until timestamptz, email_confirmed_at timestamptz);
      create table auth.sessions(id uuid primary key, user_id uuid references auth.users(id), not_after timestamptz);
      create table auth.identities(user_id uuid, provider text, identity_data jsonb);
      create table auth.flow_state(id uuid primary key, user_id uuid, provider_type text, authentication_method text,
        code_challenge_method text, code_challenge text, referrer text, created_at timestamptz default now(), auth_code_issued_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create schema member_profile;
      create table member_profile.overviews(owner_id uuid primary key, dto jsonb);
      create table member_profile.assets(id uuid primary key, owner_id uuid);
      create function member_profile.authorize_media(aid uuid) returns text language sql as $$ select 'key'::text $$;
      create function member_profile.verify_session(sid uuid) returns boolean language sql as $$ select true $$;
      grant usage on schema member_profile to service_role;
      grant execute on function member_profile.verify_session(uuid) to service_role;
      create function public.get_member_overview(username text) returns jsonb language plpgsql as $$
      begin return (select o.dto from member_profile.overviews o join public.account_profiles a on a.user_id=o.owner_id where a.username=get_member_overview.username); end $$;
    `);
    for (const migration of ['202610110001_account_profiles.sql', '20261016190000_account_onboarding_birthdate.sql', '20261122160000_guardian_registration.sql']) {
      await db.query(await readFile(new URL(`../supabase/migrations/${migration}`, import.meta.url), 'utf8'));
    }

    const reviewer = randomUUID(), legacy = randomUUID(), missingAge = randomUUID(), missingTeen = randomUUID(), unfinished = randomUUID();
    await db.query(`insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at)
      values ($1,'owner@example.test','{}',now()),($2,'legacy@example.test','{}',now()),
      ($3,'missing@example.test','{}',now()),($4,'missing-teen@example.test','{}',now()),($5,'unfinished@example.test','{}',now())`,
      [reviewer, legacy, missingAge, missingTeen, unfinished]);
    await db.query(`insert into public.account_profiles(user_id,username,terms_version,date_of_birth)
      values ($1,'owner','2026-10-18','2000-01-01'),($2,'legacy','2026-10-18',current_date - interval '16 years'),
        ($3,'missingage','2026-10-18',null),($4,'missingteen','2026-10-18',null);
    `, [reviewer, legacy, missingAge, missingTeen]);
    await db.query('update public.account_profiles set marketing_opt_in=true where user_id=$1', [legacy]);
    await db.query(`insert into member_profile.overviews values ($1,'{"username":"owner"}'),($2,'{"username":"legacy"}'),
      ($3,'{"username":"missingage"}'),($4,'{"username":"missingteen"}')`, [reviewer, legacy, missingAge, missingTeen]);
    const value = async (query, params = []) => (await db.query(query, params)).rows[0].result;
    const as = async (role, actor, query, params = [], commit = false) => {
      await db.query('begin');
      try {
        await db.query("select set_config('request.jwt.claim.sub',$1,true)", [actor ?? '']);
        await db.query(`set local role ${role}`);
        const result = await value(query, params);
        if (commit) await db.query('commit');
        return result;
      } finally { await db.query('rollback'); }
    };
    const create = (id, email, permit) => db.query('insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)', [id, email, { infirals_signup_permit: permit, data: 'kept' }]);
    const issue = (permit, email, challenge, kind = 'guardian', provider = null) => value('select public.guardian_issue_permit($1,$2,$3,$4,$5) result', [hash(permit), hash(email), challenge ? hash(challenge) : null, kind, provider]);
    const declareAdult = (permit, email, date, teenProof = null, provider = null) => value('select public.adult_declare_permit($1,$2,$3,$4,$5) result', [hash(permit), hash(email), date, teenProof ? hash(teenProof) : null, provider]);
    const createSocial = (id, email, provider, verified = true, providerEmail = email) => db.query(
      'insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values ($1,$2,$3,$4)', [
        id, email, { provider }, { email: providerEmail, email_verified: verified },
      ]);
    const callback = "https://infirals.in/auth/callback";
    async function oauthFlow(provider, redirect = callback) {
      const id = randomUUID();
      await db.query("insert into auth.flow_state(id,provider_type,authentication_method,code_challenge_method,code_challenge,referrer) values ($1,$2,'oauth','s256','pkce',$3)", [id, provider, redirect]);
      return id;
    }
    const registerFlow = (flow, provider, dob, proof = null, kind = 'adult', redirect = callback) =>
      value('select public.register_signup_oauth_intent($1,$2,$3,$4,$5,$6) result', [flow, provider, dob, proof, redirect, kind]);
    async function finishOAuth(flow, id, email, provider, verified = true) {
      await db.query('begin');
      try {
        await createSocial(id, email, provider, verified);
        await db.query('update auth.flow_state set user_id=$1,auth_code_issued_at=now() where id=$2', [id, flow]);
        await db.query('commit');
      } finally { await db.query('rollback'); }
    }
    const status = (challenge, kind = 'guardian') => value("select public.guardian_status($1,$2)->>'status' result", [hash(challenge), kind]);
    const approve = (reference, evidence, email, kind = 'guardian') => value('select public.guardian_review($1,$2,$3,true,$4,$5) result', [reference, reviewer, evidence, kind, email ? hash(email) : null]);
    const adult = randomUUID(), teen = secret(), invite = secret(), parent = secret();
    assert.equal(await value('select public.guardian_start($1,$2) result', [hash(teen), hash(invite)]), null);
    assert.deepEqual(await value("select public.get_member_overview('legacy') result"), { username: 'legacy' });
    assert.equal(await as('service_role', null, 'select public.account_oauth_guard_ready() result'), false);
    await assert.rejects(as('anon', null, 'select public.account_oauth_guard_ready() result'), { code: '42501' });

    await db.query('update account_registration.policy set enabled=true');
    assert.equal(await value('select public.guardian_start($1,$2) result', [hash(teen), hash(invite)]), null);
    const adultWhilePaused = await value("select public.guardian_start($1,$2,null,'adult') result", [hash(secret()), hash(secret())]);
    assert.ok(adultWhilePaused);
    await db.query('update account_registration.policy set teen_signup_enabled=true');
    assert.equal(await as('service_role', null, 'select public.account_oauth_guard_ready() result'), true);
    for (const provider of ['google', 'discord']) {
      const login = callback + '?intent=login&returnTo=%2Fu%2Fowner';
      const flow = await oauthFlow(provider, login);
      const email = `${provider}-login-only@example.test`;
      const denied = randomUUID();
      assert.equal(await declareAdult(secret(), email, '1995-01-01', null, provider), 'issued');
      await assert.rejects(finishOAuth(flow, denied, email, provider), { code: '42501', message: 'INFIRALS_OAUTH_SIGNUP_REQUIRED' });
      assert.equal(await value('select count(*)::int result from auth.users where id=$1', [denied]), 0);
      await db.query('update auth.flow_state set user_id=$1,auth_code_issued_at=now() where id=$2', [reviewer, flow]);
      assert.equal(await value('select user_id result from auth.flow_state where id=$1', [flow]), reviewer);
    }
    const noIntent = await oauthFlow('google');
    await assert.rejects(finishOAuth(noIntent, randomUUID(), 'no-intent@example.test', 'google'), { code: '42501' });
    assert.equal(await value('select user_id result from auth.flow_state where id=$1', [noIntent]), null);
    assert.equal(await value("select public.get_member_overview('legacy') result"), null);
    assert.equal(await value('select marketing_opt_in result from public.account_profiles where user_id=$1', [legacy]), false);
    assert.deepEqual(await value("select public.get_member_overview('owner') result"), { username: 'owner' });
    assert.equal(await as('authenticated', legacy, 'select public.guardian_account_state() result'), 'held');
    const ageStatus = 'select public.guardian_account_state() result';
    const confirmAge = 'select public.guardian_confirm_existing_age($1) result';
    assert.equal(await as('authenticated', missingAge, ageStatus), 'age_missing');
    assert.equal(await value("select public.get_member_overview('missingage') result"), null);
    const assetWithoutAge = randomUUID();
    await db.query('insert into member_profile.assets values ($1,$2)', [assetWithoutAge, missingAge]);
    assert.equal(await value('select member_profile.authorize_media($1) result', [assetWithoutAge]), null);
    await assert.rejects(as('anon', null, confirmAge, ['1995-01-01']), { code: '42501' });
    assert.equal(await as('authenticated', missingAge, confirmAge, ['1995-01-01'], true), 'confirmed');
    assert.equal(await as('authenticated', missingAge, confirmAge, ['1980-01-01']), 'unavailable');
    assert.equal(await as('authenticated', missingAge, ageStatus), 'ordinary');
    assert.deepEqual(await value("select public.get_member_overview('missingage') result"), { username: 'missingage' });
    const knownMinorDate = await value("select (current_date - interval '16 years')::date::text result");
    assert.equal(await as('authenticated', missingTeen, confirmAge, [knownMinorDate]), 'guardian_required');
    assert.equal(await value('select date_of_birth result from public.account_profiles where user_id=$1', [missingTeen]), null);
    const missingInvite = secret(), missingParent = secret();
    const missingReference = await value('select public.guardian_start($1,$2,$3) result', [hash(secret()), hash(missingInvite), missingTeen]);
    assert.ok(missingReference);
    assert.equal(await as('authenticated', missingTeen, confirmAge, ['1995-01-01']), 'unavailable');
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(missingInvite), hash(missingParent)]), missingReference);
    assert.equal(await approve(missingReference, 'GV-missing-age-teen', 'missing-teen@example.test'), true);
    assert.equal(await as('authenticated', missingTeen, ageStatus), 'private');
    const finishLink = secret(), finishCase = secret();
    const finishReference = await value('select public.guardian_start($1,$2,$3) result', [hash(finishCase), hash(finishLink), unfinished]);
    assert.ok(finishReference);
    assert.equal(await value("select public.guardian_status($1,'guardian',$2) result", [hash(finishCase), missingAge]), null);
    assert.equal(await value("select public.guardian_status($1,'guardian',$2)->>'status' result", [hash(finishCase), unfinished]), 'pending');
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(finishLink), hash(secret())]), finishReference);
    assert.equal(await approve(finishReference, 'GV-unfinished-teen', 'unfinished@example.test'), true);
    assert.equal(await as('authenticated', unfinished, ageStatus), 'private');
    await as('authenticated', unfinished, "select public.complete_account_profile('unfinished',false,true,$1) result", [knownMinorDate], true);
    assert.equal(await value("select count(*)::int result from public.account_profiles where user_id=$1 and date_of_birth is not null", [unfinished]), 1);
    const legacyChallenge = secret(), legacyInvite = secret(), legacyParent = secret();
    const legacyReference = await value('select public.guardian_start($1,$2,$3) result', [hash(legacyChallenge), hash(legacyInvite), legacy]);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(legacyInvite), hash(legacyParent)]), legacyReference);
    assert.equal(await approve(legacyReference, 'GV-existing-teen', 'other@example.test'), false);
    assert.equal(await approve(legacyReference, 'GV-existing-teen', 'legacy@example.test'), true);
    assert.equal(await as('authenticated', legacy, 'select public.guardian_account_state() result'), 'private');
    assert.equal(await value("select public.get_member_overview('legacy') result"), null);
    await assert.rejects(create(adult, 'adult@example.test', ''), { code: '42501' });
    await assert.rejects(as('anon', null, 'select public.guardian_start($1,$2) result', [hash(teen), hash(invite)]), { code: '42501' });

    const reference = await value('select public.guardian_start($1,$2) result', [hash(teen), hash(invite)]);
    assert.ok(reference);
    assert.equal(await status(teen), 'pending');
    assert.equal(await value('select count(*)::int result from auth.users'), 5);
    assert.equal(await issue(secret(), 'teen@example.test', teen), false);
    assert.equal(await declareAdult(secret(), 'alternative@example.test', '1995-01-01', teen), 'guardian_request_pending');
    const minorDate = await value("select ((now() at time zone 'Asia/Kolkata')::date - interval '17 years')::date::text result");
    assert.equal(await declareAdult(secret(), 'alternative@example.test', minorDate), 'underage');
    assert.equal(await registerFlow(await oauthFlow('google'), 'google', minorDate), 'underage');
    assert.equal(await registerFlow(await oauthFlow('google'), 'google', null, hash(teen), 'guardian'), 'approval_required');
    assert.equal(await approve(reference, 'GV-verification', 'teen@example.test'), false);
    const newInvite = secret();
    assert.equal(await value('select public.guardian_rotate_invite($1,$2) result', [hash(teen), hash(newInvite)]), reference);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(invite), hash(parent)]), null);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(newInvite), hash(parent)]), reference);
    assert.equal(await status(teen), 'review');
    assert.equal(await value('select public.guardian_cancel($1,$2) result', [hash(teen), 'unsubmitted_guardian']), false);
    assert.equal(await declareAdult(secret(), 'alternative@example.test', '1995-01-01', teen), 'review_required');
    assert.equal(await issue(secret(), 'teen@example.test', teen), false);
    await assert.rejects(as('authenticated', legacy, 'select public.guardian_review($1,$2,$3,true,$4,$5) result', [reference, reviewer, 'GV-verification', 'guardian', hash('teen@example.test')]), { code: '42501' });
    assert.equal(await approve(reference, 'GV-verification', null), false);
    assert.equal(await approve(reference, 'GV-verification', 'teen@example.test'), true);
    assert.equal(await status(teen), 'approved');
    assert.equal(await issue(secret(), 'other@example.test', teen), false);
    assert.equal(await issue(secret(), 'teen@example.test', secret()), false);

    const permit = secret(), member = randomUUID(), session = randomUUID();
    assert.equal(await issue(permit, 'teen@example.test', teen), true);
    await assert.rejects(create(member, 'other@example.test', permit), { code: '42501' });
    await create(member, 'teen@example.test', permit);
    assert.equal(await status(teen), 'used');
    assert.deepEqual(await value('select raw_user_meta_data result from auth.users where id=$1', [member]), { data: 'kept' });
    await assert.rejects(create(randomUUID(), 'teen@example.test', permit), { code: '42501' });
    assert.equal(await as('authenticated', member, 'select public.guardian_account_state() result'), 'private');

    await db.query(`insert into public.account_profiles(user_id,username,terms_version,date_of_birth,marketing_opt_in)
      values ($1,'teen','2026-10-18',current_date - interval '16 years',true)`, [member]);
    assert.equal(await value('select marketing_opt_in result from public.account_profiles where user_id=$1', [member]), false);
    assert.equal(await value('select terms_version result from public.account_profiles where user_id=$1', [member]), '2026-11-22');
    await db.query(`insert into member_profile.overviews values ($1,'{"username":"teen"}')`, [member]);
    assert.equal(await value('select count(*)::int result from member_profile.overviews where owner_id=$1', [member]), 0);
    const asset = randomUUID();
    await db.query('insert into member_profile.assets values ($1,$2)', [asset, member]);
    assert.equal(await value('select member_profile.authorize_media($1) result', [asset]), null);
    await db.query('insert into auth.sessions values ($1,$2,null)', [session, member]);
    assert.equal(await value('select public.guardian_withdraw($1) result', [hash(invite)]), false);
    assert.equal(await value('select public.guardian_withdraw($1) result', [hash(parent)]), true);
    assert.equal(await value('select count(*)::int result from auth.sessions where user_id=$1', [member]), 0);
    assert.equal(await value('select banned_until > now() result from auth.users where id=$1', [member]), true);
    assert.equal(await as('authenticated', member, 'select public.guardian_account_state() result'), 'closed');
    assert.equal(await as('authenticated', member, 'select count(*)::int result from public.account_profiles'), 0);

    const abandoned = secret(), cancelledInvite = secret();
    await value('select public.guardian_start($1,$2) result', [hash(abandoned), hash(cancelledInvite)]);
    assert.equal(await value('select public.guardian_cancel($1,$2) result', [hash(abandoned), 'adult']), false);
    assert.equal(await declareAdult(secret(), 'corrected@example.test', null, abandoned), 'guardian_request_pending');
    assert.equal(await value('select public.guardian_cancel($1,$2) result', [hash(abandoned), 'unsubmitted_guardian']), true);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(cancelledInvite), hash(secret())]), null);
    assert.equal(await status(abandoned), 'closed');
    assert.equal(await declareAdult(secret(), 'corrected@example.test', null, abandoned), 'issued');
    assert.equal(await declareAdult(secret(), 'corrected@example.test', minorDate, abandoned), 'underage');

    const consented = secret(), consentedInvite = secret();
    await value('select public.guardian_start($1,$2) result', [hash(consented), hash(consentedInvite)]);
    assert.ok(await value('select public.guardian_consent($1,$2) result', [hash(consentedInvite), hash(secret())]));
    assert.equal(await value('select public.guardian_cancel($1,$2) result', [hash(consented), 'guardian']), true);
    assert.equal(await declareAdult(secret(), 'consented@example.test', null, consented), 'review_required');

    // The provider returns the email before the transaction commits. No email
    // supplied by the signup form can be used to authorize a different account.
    const direct = await oauthFlow('google'), directId = randomUUID();
    assert.equal(await registerFlow(direct, 'discord', '1995-11-22'), 'unavailable');
    assert.equal(await registerFlow(direct, 'google', '1995-11-22', null, 'adult', 'https://example.test/auth/callback'), 'unavailable');
    await assert.rejects(as('authenticated', reviewer,
      'select public.register_signup_oauth_intent($1,$2,$3,null,$4,$5) result', [direct, 'google', '1995-11-22', callback, 'adult']), { code: '42501' });
    assert.equal(await registerFlow(direct, 'google', '1995-11-22'), 'issued');
    assert.equal(await registerFlow(direct, 'google', '1995-11-22'), 'pending');
    await assert.rejects(finishOAuth(direct, directId, 'direct@example.test', 'google', false), { code: '42501' });
    await finishOAuth(direct, directId, 'direct@example.test', 'google');
    assert.equal(await as('authenticated', directId, 'select public.account_signup_birthdate()::text result'), '1995-11-22');
    assert.equal(await as('authenticated', reviewer, 'select public.account_signup_birthdate()::text result'), null);
    await assert.rejects(as('authenticated', directId, 'select public.complete_account_profile($1,false,true,$2) result', ['directoauth', '1996-11-22'], true), { code: '42501' });
    await as('authenticated', directId, 'select public.complete_account_profile($1,false,true,$2) result', ['directoauth', '1995-11-22'], true);
    assert.equal(await as('authenticated', directId, 'select public.account_signup_birthdate()::text result'), null);

    const expired = await oauthFlow('discord');
    assert.equal(await registerFlow(expired, 'discord', '1995-11-22'), 'issued');
    await db.query("update account_registration.oauth_signup_intents set expires_at=now()-interval '1 second' where flow_id=$1", [expired]);
    await assert.rejects(finishOAuth(expired, randomUUID(), 'expired-oauth@example.test', 'discord'), { code: '42501' });

    await db.query('update account_registration.policy set adult_assurance_required=true');
    const kaiEvidence = hash(secret());
    const kaiAdultPermit = secret();
    const kaiAdultEmail = 'adult-assured@example.test';
    const kaiAdultFlow = await oauthFlow('google');
    assert.equal(await declareAdult(kaiAdultPermit, kaiAdultEmail, '1995-01-01'), 'verification_required');
    assert.equal(await registerFlow(kaiAdultFlow, 'google', '1995-01-01'), 'verification_required');
    const issueWithEvidence = () => value('select public.adult_declare_permit($1,$2,$3,null,null,$4) result',
      [hash(kaiAdultPermit), hash(kaiAdultEmail), '1995-01-01', kaiEvidence]);
    const registerWithEvidence = () => value('select public.register_signup_oauth_intent($1,$2,$3,null,$4,$5,$6) result',
      [kaiAdultFlow, 'google', '1995-01-01', callback, 'adult', kaiEvidence]);
    assert.equal(await issueWithEvidence(), 'issued');
    assert.equal(await registerWithEvidence(), 'issued');
    await assert.rejects(finishOAuth(kaiAdultFlow, randomUUID(), 'kai-unverified@example.test', 'google', false), { code: '42501' });
    await create(randomUUID(), kaiAdultEmail, kaiAdultPermit);
    await assert.rejects(finishOAuth(kaiAdultFlow, randomUUID(), 'already-used-evidence@example.test', 'google'), { code: '42501' });
    assert.equal(await issueWithEvidence(), 'verification_required');
    await db.query('update account_registration.policy set adult_assurance_required=false');

    const directTeen = secret(), directTeenInvite = secret(), directTeenEmail = 'direct-teen@example.test';
    const directTeenRef = await value('select public.guardian_start($1,$2) result', [hash(directTeen), hash(directTeenInvite)]);
    await value('select public.guardian_consent($1,$2) result', [hash(directTeenInvite), hash(secret())]);
    assert.equal(await approve(directTeenRef, 'GV-direct-teen', directTeenEmail), true);
    const directTeenFlow = await oauthFlow('discord');
    assert.equal(await registerFlow(directTeenFlow, 'discord', null, hash(directTeen), 'guardian'), 'issued');
    await assert.rejects(finishOAuth(directTeenFlow, randomUUID(), 'wrong-email@example.test', 'discord'), { code: '42501' });
    const directTeenId = randomUUID();
    await finishOAuth(directTeenFlow, directTeenId, directTeenEmail, 'discord');
    assert.equal(await as('authenticated', directTeenId, ageStatus), 'private');

    const kaiTeen = secret(), kaiInvite = secret(), kaiWithdrawal = secret(), kaiProof = hash(secret());
    const kaiParentEmail = 'kai-parent@example.test', kaiTeenEmail = 'kai-teen@example.test';
    const prepareKai = 'select public.guardian_prepare_kai_confirmation($1,$2,$3,$4) result';
    const kaiArguments = [hash(kaiTeen), hash(kaiInvite), kaiProof, hash(kaiParentEmail)];
    assert.equal(await value(prepareKai, kaiArguments), 'pending');
    assert.equal(await value(prepareKai, [hash(secret()), hash(secret()), kaiProof, hash(kaiParentEmail)]), 'closed');
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(kaiInvite), hash(secret())]), null);
    assert.equal(await value('select public.guardian_rotate_invite($1,$2) result', [hash(kaiTeen), hash(secret())]), null);
    assert.equal(await issue(secret(), kaiTeenEmail, kaiTeen), false);
    assert.equal(await value('select public.guardian_kai_confirmation_sent($1,$2) result', [hash(kaiTeen), kaiProof]), true);
    assert.equal(await value(prepareKai, kaiArguments), 'sent');
    const confirmKai = 'select public.guardian_confirm_kai_email($1,$2,$3) result';
    const confirmArgs = [hash(kaiInvite), hash(kaiWithdrawal), hash(kaiTeenEmail)];
    await assert.rejects(as('authenticated', reviewer, confirmKai, confirmArgs), { code: '42501' });
    assert.equal(await value(confirmKai, [hash(secret()), hash(kaiWithdrawal), hash(kaiTeenEmail)]), false);
    assert.equal(await value(confirmKai, [hash(kaiInvite), hash(kaiWithdrawal), hash(kaiParentEmail)]), false);
    assert.equal(await value(confirmKai, confirmArgs), true);
    assert.equal(await value(confirmKai, confirmArgs), true);
    assert.equal(await value(confirmKai, [hash(kaiInvite), hash(kaiWithdrawal), hash('different@example.test')]), false);
    const kaiSignup = await oauthFlow('google'), kaiMember = randomUUID();
    assert.equal(await registerFlow(kaiSignup, 'google', null, hash(kaiTeen), 'guardian'), 'issued');
    await assert.rejects(finishOAuth(kaiSignup, kaiMember, kaiParentEmail, 'google'), { code: '42501' });
    await finishOAuth(kaiSignup, kaiMember, kaiTeenEmail, 'google');
    assert.equal(await as('authenticated', kaiMember, ageStatus), 'private');
    assert.equal(await value('select public.guardian_withdraw($1) result', [hash(kaiWithdrawal)]), true);
    assert.equal(await as('authenticated', kaiMember, ageStatus), 'closed');

    const adultChallenge = secret(), adultInvite = secret();
    const adultRef = await value('select public.guardian_start($1,$2,null,$3) result', [hash(adultChallenge), hash(adultInvite), 'adult']);
    assert.deepEqual(await value('select public.guardian_status($1,$2) result', [hash(adultChallenge), 'adult']), { status: 'review', reference: adultRef });
    assert.equal(await status(adultChallenge), null);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(adultInvite), hash(secret())]), null);
    assert.equal(await issue(secret(), 'adult@example.test', adultChallenge, 'adult'), false);
    assert.equal(await approve(adultRef, 'GV-adult-proof', 'adult@example.test'), false);
    assert.equal(await approve(adultRef, 'GV-adult-proof', null, 'adult'), false);
    await assert.rejects(approve(adultRef, 'GV-verification', 'adult@example.test', 'adult'), { code: '23505' });
    assert.equal(await approve(adultRef, 'GV-adult-proof', 'adult@example.test', 'adult'), true);
    assert.equal(await issue(secret(), 'adult@example.test', null, 'adult'), false);
    assert.equal(await issue(secret(), 'adult@example.test', adultChallenge), false);
    assert.equal(await issue(secret(), 'other@example.test', adultChallenge, 'adult'), false);
    const adultPermit = secret();
    assert.equal(await issue(adultPermit, 'adult@example.test', adultChallenge, 'adult'), true);
    await create(adult, 'adult@example.test', adultPermit);
    await assert.rejects(db.query(`insert into public.account_profiles(user_id,username,terms_version,date_of_birth)
      values ($1,'adult','2026-10-18',current_date - interval '16 years')`, [adult]), { code: '42501' });
    assert.equal(await as('authenticated', adult, 'select public.guardian_account_state() result'), 'ordinary');

    const setup = randomUUID(), setupPermit = secret(), setupEmail = 'setup@example.test', setupSession = randomUUID();
    assert.equal(await declareAdult(setupPermit, setupEmail, null), 'issued');
    await create(setup, setupEmail, setupPermit);
    assert.equal(await value("select raw_user_meta_data->>'infirals_signup_birthdate' result from auth.users where id=$1", [setup]), null);
    assert.equal(await as('authenticated', setup, 'select public.guardian_identity_active() result'), false);
    await db.query('insert into auth.sessions values ($1,$2,null)', [setupSession, setup]);
    assert.equal(await as('service_role', setup, 'select member_profile.verify_session($1) result', [setupSession]), false);
    const noteAge = 'select public.guardian_note_onboarding_age($1) result';
    assert.equal(await as('authenticated', setup, noteAge, [knownMinorDate], true), true);
    assert.equal(await as('authenticated', setup, ageStatus), 'held');
    const finishSetup = 'select public.complete_account_profile($1,false,true,$2) result';
    await assert.rejects(as('authenticated', setup, finishSetup, ['profilestep', '1995-01-01'], true), { code: '42501' });
    assert.equal(await value('select count(*)::int result from public.account_profiles where user_id=$1', [setup]), 0);
    const correction = await value('select public.account_age_review_open($1,$2,$3) result', [setup, reviewer, 'AR-setup-report']);
    assert.ok(correction);
    assert.equal(await value('select public.account_age_review_restore($1,$2,$3,$4) result', [correction, reviewer, 'AR-setup-adult', '1995-01-01']), true);
    await as('authenticated', setup, finishSetup, ['profilestep', '1995-01-01'], true);
    assert.equal(await as('authenticated', setup, 'select public.guardian_identity_active() result'), true);

    const ordinary = randomUUID(), ordinaryEmail = 'ordinary@example.test', ordinaryPermit = secret();
    assert.equal(await declareAdult(ordinaryPermit, ordinaryEmail, '1995-01-01'), 'issued');
    await assert.rejects(create(ordinary, 'alternative@example.test', ordinaryPermit), { code: '42501' });
    await create(ordinary, ordinaryEmail, ordinaryPermit);
    assert.equal(await value("select raw_user_meta_data->>'infirals_signup_birthdate' result from auth.users where id=$1", [ordinary]), '1995-01-01');
    await assert.rejects(create(randomUUID(), ordinaryEmail, ordinaryPermit), { code: '42501' });
    await db.query("insert into public.account_profiles(user_id,username,terms_version,date_of_birth) values ($1,'ordinary','2026-10-18','1995-01-01')", [ordinary]);
    assert.equal(await value("select raw_user_meta_data->>'infirals_signup_birthdate' result from auth.users where id=$1", [ordinary]), null);
    const ordinarySession = randomUUID(), ordinaryAsset = randomUUID();
    await db.query('insert into auth.sessions values ($1,$2,null)', [ordinarySession, ordinary]);
    await db.query('insert into member_profile.assets values ($1,$2)', [ordinaryAsset, ordinary]);
    await db.query(`insert into member_profile.overviews values ($1,'{"username":"ordinary"}')`, [ordinary]);
    await db.query('update public.account_profiles set marketing_opt_in=true where user_id=$1', [ordinary]);
    const openReview = 'select public.account_age_review_open($1,$2,$3) result';
    const holdArgs = [ordinary, reviewer, 'AR-factual-report'];
    await assert.rejects(as('authenticated', ordinary, openReview, holdArgs), { code: '42501' });
    const caseId = await value(openReview, holdArgs);
    assert.ok(caseId);
    assert.equal(await value(openReview, holdArgs), caseId);
    assert.equal(await as('authenticated', ordinary, ageStatus), 'age_review');
    assert.equal(await as('authenticated', ordinary, 'select public.guardian_identity_active() result'), false);
    assert.equal(await as('authenticated', ordinary, 'select count(*)::int result from public.account_profiles'), 0);
    assert.equal(await value("select public.get_member_overview('ordinary') result"), null);
    assert.equal(await value('select member_profile.authorize_media($1) result', [ordinaryAsset]), null);
    assert.equal(await value('select count(*)::int result from auth.sessions where user_id=$1', [ordinary]), 0);
    assert.equal(await value('select marketing_opt_in result from public.account_profiles where user_id=$1', [ordinary]), false);
    assert.equal(await as('authenticated', ordinary, confirmAge, ['1990-07-09']), 'unavailable');
    const restoreReview = 'select public.account_age_review_restore($1,$2,$3,$4) result';
    const restoreArgs = [caseId, reviewer, 'AR-verified-adult', '1990-07-09'];
    await assert.rejects(as('authenticated', ordinary, restoreReview, restoreArgs), { code: '42501' });
    assert.equal(await value(restoreReview, [caseId, reviewer, 'AR-verified-adult', knownMinorDate]), false);
    assert.equal(await value(restoreReview, restoreArgs), true);
    assert.equal(await value(restoreReview, restoreArgs), false);
    assert.equal(await as('authenticated', ordinary, ageStatus), 'ordinary');
    assert.deepEqual(await value("select public.get_member_overview('ordinary') result"), { username: 'ordinary' });
    assert.equal(await value('select date_of_birth::text result from public.account_profiles where user_id=$1', [ordinary]), '1990-07-09');

    const online = secret(), onlineInvite = secret(), onlineParent = secret(), onlineEmail = 'online@example.test';
    const onlineRef = await value('select public.guardian_start($1,$2) result', [hash(online), hash(onlineInvite)]);
    assert.equal(await value('select public.guardian_consent($1,$2) result', [hash(onlineInvite), hash(onlineParent)]), onlineRef);
    const lookupParent = parent => value('select public.guardian_parent_case($1,$2) result', [onlineRef, hash(parent)]);
    const finishParent = (parent, proof, email) => value('select public.guardian_verify_parent($1,$2,$3,$4) result', [onlineRef, hash(parent), proof, hash(email)]);
    const providerProof = 'PV-' + hash('provider-evidence');
    assert.equal(await lookupParent(secret()), null);
    assert.deepEqual(await lookupParent(onlineParent), { status: 'review' });
    assert.equal(await issue(secret(), onlineEmail, online), false);
    assert.equal(await finishParent(onlineParent, 'unverified-input', onlineEmail), false);
    assert.equal(await finishParent(secret(), providerProof, onlineEmail), false);
    await assert.rejects(as('anon', null, 'select public.guardian_verify_parent($1,$2,$3,$4) result', [onlineRef, hash(onlineParent), providerProof, hash(onlineEmail)]), { code: '42501' });
    assert.equal(await finishParent(onlineParent, providerProof, onlineEmail), true);
    assert.equal(await finishParent(onlineParent, providerProof, onlineEmail), true);
    assert.equal(await finishParent(onlineParent, providerProof, ordinaryEmail), false);
    assert.equal(await issue(secret(), ordinaryEmail, online), false);
    const onlinePermit = secret();
    assert.equal(await issue(onlinePermit, onlineEmail, online), true);
    await db.query('update account_registration.policy set teen_signup_enabled=false');
    assert.equal(await issue(secret(), onlineEmail, online), false);
    await assert.rejects(create(randomUUID(), onlineEmail, onlinePermit), { code: '42501' });
    await db.query('update account_registration.policy set teen_signup_enabled=true');
    assert.equal(await declareAdult(secret(), onlineEmail, '1995-01-01', null, 'discord'), 'review_required');
    assert.equal(await issue(secret(), onlineEmail, null, 'guardian', 'discord'), false);
    assert.equal(await issue(secret(), ordinaryEmail, online, 'guardian', 'discord'), false);
    assert.equal(await issue(secret(), onlineEmail, online, 'guardian', 'discord'), true);
    const socialTeen = randomUUID();
    await assert.rejects(createSocial(socialTeen, onlineEmail, 'google'), { code: '42501' });
    await assert.rejects(createSocial(socialTeen, onlineEmail, 'discord', false), { code: '42501' });
    await assert.rejects(createSocial(socialTeen, onlineEmail, 'discord', true, ordinaryEmail), { code: '42501' });
    await createSocial(socialTeen, onlineEmail, 'discord');
    await assert.rejects(createSocial(randomUUID(), onlineEmail, 'discord'), { code: '42501' });
    assert.equal(await as('authenticated', socialTeen, 'select public.guardian_account_state() result'), 'private');
    assert.equal(await value('select public.guardian_withdraw($1) result', [hash(onlineParent)]), true);
    assert.equal(await as('authenticated', socialTeen, 'select public.guardian_account_state() result'), 'closed');

    const googleEmail = 'google@example.test', googlePermit = secret(), googleUser = randomUUID();
    assert.equal(await declareAdult(googlePermit, googleEmail, '1995-01-01', null, 'google'), 'issued');
    await assert.rejects(create(googleUser, googleEmail, googlePermit), { code: '42501' });
    await assert.rejects(createSocial(googleUser, 'different@example.test', 'google'), { code: '42501' });
    await createSocial(googleUser, googleEmail, 'google');
    assert.equal(await value("select raw_user_meta_data->>'infirals_signup_birthdate' result from auth.users where id=$1", [googleUser]), '1995-01-01');
    assert.equal(await as('authenticated', googleUser, 'select public.guardian_account_state() result'), 'ordinary');
  } finally {
    if (wasm) await wasm.close();
    else await db?.end();
    if (started) await postgres.stop();
  }
});
