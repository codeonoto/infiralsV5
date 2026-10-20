// Actual local Auth -> onboarding Route Handler -> private DB -> owner API.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import pg from 'pg';
import {mergeProfileDraft} from '../src/components/account/profile-design/profile-draft-merge.ts';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES, 'yes');
const base = process.env.P3_API_TEST_URL, auth = process.env.P2_SUPABASE_TEST_URL;
for (const url of [base, auth]) assert.ok(['localhost', '127.0.0.1'].includes(new URL(url).hostname));
const admin = createClient(auth, process.env.P2_SUPABASE_TEST_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const username = 'dob_' + randomUUID().replaceAll('-', '').slice(0, 12);
const email = username + '@example.invalid', password = randomUUID() + 'Ab1!';
const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
assert.ifError(created.error);
let cookies = [];
try {
  const client = createServerClient(auth, process.env.P2_SUPABASE_TEST_ANON_KEY, { cookies: { getAll: () => cookies, setAll: values => { for (const value of values) { cookies = cookies.filter(c => c.name !== value.name); cookies.push(value); } } } });
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  const cookie = cookies.filter(c => c.value).map(c => `${c.name}=${c.value}`).join('; ');
  const navigation = async () => {
    const response = await fetch(base + '/account/navigation', { headers: { Cookie: cookie } });
    assert.equal(response.status, 200);
    return response.json();
  };
  assert.deepEqual(await navigation(), { signedIn: false });
  assert.equal((await client.from('account_profiles').select('username').maybeSingle()).data, null);
  for (const route of ['/account', '/account/profile/edit', '/auth']) {
    const response = await fetch(base + route, { headers: { Cookie: cookie }, redirect: 'manual' });
    if (response.status === 307) {
      assert.equal(new URL(response.headers.get('location'), base).pathname, '/account/onboarding', route);
    } else {
      // Layout streaming can send headers before the protected page redirects.
      assert.equal(response.status, 200, route);
      const html = await response.text();
      assert.match(html, /NEXT_REDIRECT[^<]*\/account\/onboarding|http-equiv="refresh"[^>]*\/account\/onboarding/, route);
      assert.ok(!html.includes('Saved profile loaded.'), route);
    }
  }
  const send = data => fetch(base + '/account/profile', { method: 'POST', headers: { Origin: base, Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ username, marketingOptIn: false, termsAccepted: true, ...data }) });
  for (const dob of [undefined, '', '2001-02-29', '2999-01-01']) assert.equal((await send({ dob })).status, 400);
  assert.deepEqual(await navigation(), { signedIn: false });
  assert.equal((await client.from('account_profiles').select('username').maybeSingle()).data, null);
  assert.equal((await send({ dob: '2000-02-29' })).status, 200);
  const registered = await navigation();
  assert.equal(registered.signedIn, true);
  assert.equal(registered.displayName, username);
  assert.deepEqual(Object.keys(registered).sort(), ['avatar', 'displayName', 'signedIn']);
  const owner = await fetch(base + '/api/member-profile', { headers: { Cookie: cookie } });
  assert.equal(owner.status, 200);
  const result = await owner.json();
  assert.equal(result.profile.dob, '2000-02-29');
  assert.equal(result.exists, true);
  assert.equal(result.dobChangesUsed, 0);
  // Reproduce the legacy backfill bug: content existed at revision zero,
  // which the public RPC treated as still waiting for its first Save.
  const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});
  try {
    await db.connect();await db.query('begin');
    await db.query('update member_profile.state set profile_revision=0 where owner_id=$1',[created.data.user.id]);
    await db.query('select member_profile.rebuild($1)',[created.data.user.id]);
    assert.equal((await db.query('select public.get_member_overview($1) dto',[username])).rows[0].dto,null);
    const migration=await fs.readFile(new URL('../supabase/migrations/20261017201000_member_profile_initial_visibility.sql',import.meta.url),'utf8');
    await db.query(migration.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
    const fixed=(await db.query('select public.get_member_overview($1) dto',[username])).rows[0].dto;
    assert.equal(fixed.username,username);
    assert.ok(!JSON.stringify(fixed).includes('2000-02-29'));
    await db.query('rollback');
  }finally{await db.end();}
  assert.match(owner.headers.get('cache-control'), /no-store/);
  assert.equal((await send({ dob: '1999-01-01' })).status, 200);
  const retry = await fetch(base + '/api/member-profile', { headers: { Cookie: cookie } });
  assert.equal((await retry.json()).profile.dob, '2000-02-29');
  const visitor = await fetch(base + '/u/' + username);
  assert.equal(visitor.status, 200);
  const visitorHTML = await visitor.text();
  assert.ok(!visitorHTML.includes('2000-02-29'));
  assert.ok(visitorHTML.includes(username));
  assert.ok(!visitorHTML.includes('NEXT_HTTP_ERROR_FALLBACK;404'));
  const overview = await fetch(base + '/api/member-profile/public/' + username);
  assert.equal(overview.status, 200);
  const publicData = await overview.json();
  assert.equal(publicData.username, username);
  assert.equal(publicData.displayName, username);
  assert.ok(!JSON.stringify(publicData).includes('2000-02-29'));
  const loadOwner=async()=>{
    const response=await fetch(base+'/api/member-profile',{headers:{Cookie:cookie}});
    assert.equal(response.status,200);return response.json();
  };
  const saveProfile=(profile,revision)=>fetch(base+'/api/member-profile',{method:'PATCH',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({contractVersion:'member-profile-v2',profile,expectedRevision:revision,requestKey:randomUUID()})});
  const baseline=await loadOwner();
  const remoteSave=await saveProfile({...baseline.profile,displayName:'Other tab saved'},baseline.profileRevision);
  assert.equal(remoteSave.status,200);
  const staleSave=await saveProfile({...baseline.profile,bio:'Unsaved local bio'},baseline.profileRevision);
  assert.equal(staleSave.status,409);
  assert.equal((await staleSave.json()).error.code,'REVISION_CONFLICT');
  const saved=await loadOwner();
  const draftOf=profile=>({identity:{displayName:profile.displayName,firstName:profile.firstName,lastName:profile.lastName,dob:profile.dob,bio:profile.bio,pronouns:profile.pronouns,location:profile.location,avatar:''},theme:profile.appearance,character:{id:'none',name:'None',category:'Others',src:null},socials:{},gaming:{},favorites:[],spotify:''});
  const local=draftOf(baseline.profile);local.identity.bio='Unsaved local bio';
  const merged=mergeProfileDraft(draftOf(baseline.profile),local,draftOf(saved.profile));
  assert.deepEqual(merged.conflicts,[]);
  const combined={...saved.profile};
  for(const key of ['displayName','firstName','lastName','dob','bio','pronouns','location'])combined[key]=merged.draft.identity[key];
  assert.equal((await saveProfile(combined,saved.profileRevision)).status,200);
  const confirmed=await loadOwner();
  assert.equal(confirmed.profile.displayName,'Other tab saved');
  assert.equal(confirmed.profile.bio,'Unsaved local bio');
  assert.equal((await saveProfile({...combined,bio:'Another stale attempt'},saved.profileRevision)).status,409);
  console.log('PASS two-tab stale Save rejection, retained local draft, three-way merge, combined Save, and repeated-race protection');
  console.log('PASS actual Auth, atomic onboarding, private DOB, immediate visitor Overview without Save, and retry preservation');
} finally {
  assert.ifError((await admin.auth.admin.deleteUser(created.data.user.id)).error);
}
