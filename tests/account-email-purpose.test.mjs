import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deletionEmailRedirect,deletionEmailCondition,deletionEmailCopy} from '../src/lib/accounts/deletion-email.mjs';
import {createDeletionProof,validDeletionProof} from '../src/lib/accounts/account-deletion-proof.mjs';
import {accountLifecycleEmail} from '../workers/email/account-lifecycle.mjs';
import worker,{invokeAccountDeletion} from '../workers/account-deletion/worker.mjs';

test('deletion messages select exact trusted action markers without OTPs or authorizing deletion',()=>{
  for(const intent of ['schedule','delete_now']) {
    assert.equal(deletionEmailRedirect('https://infirals.in',intent),`https://infirals.in/account/deletion?email_action=${intent}`);
    assert.match(deletionEmailCondition(intent),/eq \.RedirectTo/);
    assert.doesNotMatch(deletionEmailCopy[intent].description,/sign-in page|Welcome back/i);
  }
  assert.throws(()=>deletionEmailRedirect('https://infirals.in','other'));
  const value=createDeletionProof('owner','test@example.invalid','verified','secret',1000,'schedule');
  assert.equal(validDeletionProof(value,'owner','test@example.invalid','verified','secret',1001,'schedule'),true);
  assert.equal(validDeletionProof(value,'owner','test@example.invalid','verified','secret',1001,'delete_now'),false);
});

test('generated OTP templates distinguish both deletion actions and retain real sign-in fallback',()=>{
  const html=readFileSync('docs/accounts/emails/magic-link-or-otp.html','utf8');
  assert.match(html,/Confirm account deactivation/);
  assert.match(html,/Confirm permanent deletion/);
  assert.match(html,/Welcome back/);
  assert.match(html,/{{ \.Token }}/);
  assert.doesNotMatch(html,/href="[^\"]*{{ \.Token }}/);
  const manifest=JSON.parse(readFileSync('docs/accounts/emails/manifest.json','utf8'));
  assert.equal(manifest.find(x=>x.id==='magic-link-or-otp').subject,'Your INFIRALS verification code');
  assert.equal(manifest.find(x=>x.id==='reset-password').subject,'Your INFIRALS password verification code');
  for(const item of manifest) {
    assert.ok(item.subject.length<=255);
    assert.ok(readFileSync(`docs/accounts/emails/${item.id}.html`,'utf8').includes('<h1'));
  }
});

test('lifecycle notices report the actual event, a precise deadline, and no misleading sign-in or OTP instructions',()=>{
  for(const kind of ['scheduled','cancelled','deleted']) {
    const message=accountLifecycleEmail(kind,{dueAt:'2026-10-18T12:00:00Z'});
    assert.doesNotMatch(message.html,/Welcome back|{{ \.Token }}|YOUR ONE-TIME CODE/);
    assert.match(message.html,/INFIRALS/);
    assert.ok(message.subject&&message.text);
  }
  assert.match(accountLifecycleEmail('scheduled',{dueAt:'2026-10-18T12:00:00Z'}).text,/2026-10-18 12:00:00 UTC/);
  assert.match(accountLifecycleEmail('scheduled',{dueAt:'2026-10-18T12:00:00.357Z'}).text,/2026-10-18 12:00:00 UTC/);
  assert.doesNotMatch(accountLifecycleEmail('deleted').text,/Sign in to/);
  assert.throws(()=>accountLifecycleEmail('scheduled',{dueAt:'invalid'}));
  assert.throws(()=>accountLifecycleEmail('unexpected'));
});

test('scheduler defaults off, has no public execution route, and never sends its secret to a redirect',async()=>{
  let called=false;
  assert.deepEqual(await invokeAccountDeletion({},async()=>{called=true;}),{status:'disabled'});
  assert.equal(called,false);
  assert.equal((await worker.fetch()).status,404);
  const env={ACCOUNT_DELETION_SCHEDULE_ENABLED:'true',ACCOUNT_DELETION_WORKER_SECRET:'a'.repeat(32)};
  await assert.rejects(invokeAccountDeletion({...env,ACCOUNT_DELETION_WORKER_SECRET:''}),/NOT_CONFIGURED/);
  const result=await invokeAccountDeletion(env,async(url,options)=>{
    assert.equal(url,'https://infirals.in/api/account/deletion/worker');
    assert.equal(options.redirect,'error');assert.equal(options.method,'POST');
    assert.equal(options.headers.Authorization,'Bearer '+env.ACCOUNT_DELETION_WORKER_SECRET);
    return Response.json({deleted:1,retry:0});
  });
  assert.deepEqual(result,{status:'completed',deleted:1,retry:0});
  await assert.rejects(invokeAccountDeletion(env,async()=>Response.json({deleted:100,retry:0})),/INVALID/);
  await assert.rejects(invokeAccountDeletion(env,async()=>new Response('unavailable',{status:503})),/UNAVAILABLE/);
  await assert.rejects(invokeAccountDeletion(env,async()=>new Response('x'.repeat(1025))),/INVALID/);
});
