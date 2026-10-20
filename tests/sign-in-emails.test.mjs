import test from 'node:test';
import assert from 'node:assert/strict';
import {signInEmails} from '../src/lib/accounts/sign-in-emails.ts';

test('each linked provider shows its own email, including different provider addresses',()=>{
  const user={email:'login@example.invalid',email_confirmed_at:'2026-10-17',identities:[
    {provider:'google',identity_data:{email:'google@example.invalid',access_token:'private'}},
    {provider:'discord',identity_data:{email:'discord@example.invalid'}},
  ]};
  assert.deepEqual(signInEmails(user,true),{google:'google@example.invalid',discord:'discord@example.invalid',email:'login@example.invalid'});
});
test('missing provider email never falls back to a different provider or the primary account email',()=>{
  assert.deepEqual(signInEmails({email:'primary@example.invalid',email_confirmed_at:'2026-10-17',identities:[{provider:'discord',identity_data:{username:'member'}},{provider:'google',identity_data:{email:123}}]},false),{google:null,discord:null,email:null});
  assert.deepEqual(signInEmails({email:'unverified@example.invalid'},true),{google:null,discord:null,email:null});
});
