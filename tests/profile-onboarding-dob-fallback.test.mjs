import test from 'node:test';
import assert from 'node:assert/strict';
import {Repository} from '../src/lib/member-profile/repository.mjs';
import {defaultProfileAppearance} from '../src/lib/member-profile/appearance.mjs';

const subject='00000000-0000-4000-8000-000000000001';
async function snapshot(data,onboardingDOB='2000-02-29') {
  const db={query:async sql=>{
    if(sql.includes("next_reset"))return {rows:[{today:'2026-10-18',next_reset:'2026-10-18T18:30:00Z'}]};
    if(sql.includes('as onboarding_dob'))return {rows:[{username:'member_test',onboarding_dob:onboardingDOB,data,dob_changes:0,dob_corrections_available:true}]};
    if(sql.includes('get_discord_account()')||sql.includes('has_email_password()'))return {rows:[{value:null}]};
    return {rows:[]};
  }};
  return Repository.prototype.snapshot.call({member:async()=>{}},db,subject);
}
test('signup DOB pre-fills an existing profile whose DOB is empty or absent',async()=>{
  for(const data of [{displayName:'Saved name',dob:'',bio:'Saved bio'},{displayName:'Saved name',bio:'Saved bio'}]) {
    const original=structuredClone(data);
    const result=await snapshot(data);
    assert.equal(result.profile.dob,'2000-02-29');
    assert.equal(result.profile.displayName,'Saved name');
    assert.equal(result.profile.bio,'Saved bio');
    assert.deepEqual(data,original);
  }
});
test('a corrected profile DOB takes priority over the original signup DOB',async()=>{
  const result=await snapshot({dob:'2001-01-01'});
  assert.equal(result.profile.dob,'2001-01-01');
});
test('uninitialized legacy accounts use the private signup DOB without inventing a date',async()=>{
  assert.equal((await snapshot(null)).profile.dob,'2000-02-29');
  assert.equal((await snapshot(null,null)).profile.dob,'');
});

test('new profiles use cream and later reads preserve the saved user appearance',async()=>{
  assert.deepEqual((await snapshot(null)).profile.appearance, defaultProfileAppearance);
  for (const appearance of [defaultProfileAppearance, {mode:'dark',start:'#123456',end:'#654321'}, {mode:'light',start:'#AABBCC',end:'#112233'}]) {
    const data={dob:'2000-02-29',appearance:{...appearance}};
    assert.deepEqual((await snapshot(data)).profile.appearance,appearance);
    assert.deepEqual(data.appearance,appearance);
  }
});
