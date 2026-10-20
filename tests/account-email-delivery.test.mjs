import test from 'node:test';
import assert from 'node:assert/strict';
import {AccountEmailDelivery} from '../src/lib/accounts/account-email-delivery.mjs';

function fixture(fetcher) {
 const events=[{id:'event-one',lease_token:'lease-one',recipient:'owner@example.invalid',kind:'deleted',due_at:null}];
 const finished=[];
 const repository={transaction:async(subject,role,fn)=>{assert.equal(subject,null);assert.equal(role,'service_role');return fn({query:async(sql,args)=>{if(sql.includes('claim_account_emails'))return {rows:events};finished.push(args);return {rows:[]};}});}};
 return {delivery:new AccountEmailDelivery(repository,{key:'private-test-key',fetcher}),finished};
}
test('deletion event sender uses a stable retry key, fixed destination and actual-result copy',async()=>{
 const {delivery,finished}=fixture(async(url,options)=>{
  assert.equal(url,'https://api.resend.com/emails');assert.equal(options.redirect,'error');
  assert.equal(options.headers['Idempotency-Key'],'infirals-account-event-event-one');
  const body=JSON.parse(options.body);assert.deepEqual(body.to,['owner@example.invalid']);
  assert.equal(body.subject,'Your INFIRALS account was permanently deleted');
  assert.doesNotMatch(body.html,/Welcome back|one-time code/i);
  return Response.json({id:'provider-id'});
 });
 assert.deepEqual(await delivery.run(),{accepted:1,retry:0,configured:true});
 assert.deepEqual(finished,[['event-one','lease-one',true]]);
});
test('provider failures retain retryable events and missing sender credentials do not claim mail',async()=>{
 for(const fetcher of [async()=>new Response('',{status:429}),async()=>{throw Error('network');}]) {
  const {delivery,finished}=fixture(fetcher);assert.deepEqual(await delivery.run(),{accepted:0,retry:1,configured:true});assert.deepEqual(finished,[['event-one','lease-one',false]]);
 }
 const delivery=new AccountEmailDelivery({transaction(){throw Error('must not claim');}},{key:''});
 assert.deepEqual(await delivery.run(),{accepted:0,retry:0,configured:false});
});
