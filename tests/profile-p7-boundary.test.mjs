import assert from 'node:assert/strict';
import test from 'node:test';
import {validProfileDob} from '../src/lib/member-profile/age.mjs';
import {createModeration} from '../src/lib/member-profile/moderation.mjs';
import {searchRegions,validRegion} from '../src/lib/member-profile/regions.mjs';

test('Region catalog resolves city/state aliases and never accepts a street address as a location',()=>{
  assert.equal(searchRegions('Bhopal')[0],'Bhopal, Madhya Pradesh, India');
  assert.equal(searchRegions('MP')[0],'Madhya Pradesh, India');
  assert.ok(searchRegions('12 Example Road Bhopal').includes('Bhopal, Madhya Pradesh, India'));
  for(const value of ['12 Example Road Bhopal','MP','Bhopal','<script>','x'.repeat(161)])assert.equal(validRegion(value),false);
  assert.equal(validRegion('Madhya Pradesh, India'),true);assert.equal(validRegion(''),true);
  assert.deepEqual(searchRegions('x'.repeat(161)),[]);assert.ok(searchRegions('in').length<=12);
});

test('Required DOB accepts all valid non-future birthdays without an age threshold',()=>{
  for(const dob of ['2012-10-14','2012-10-15','2016-10-14','2026-10-14','2008-02-29'])assert.equal(validProfileDob(dob,'2026-10-14'),true);
  for(const dob of ['','0000-01-01','2026-10-15','2019-02-29','invalid'])assert.equal(validProfileDob(dob,'2026-10-14'),false);
});
test('Real moderation adapter sends only normalized bytes to the fixed endpoint',async()=>{
  let observed;
  const adapter=createModeration('TEST_KEY','reject-flagged-v1',async(url,options)=>{
    observed={url,options};return Response.json({model:'omni-moderation-latest',results:[{flagged:false,categories:{sexual:false,violence:false}}]});
  });
  assert.equal(await adapter(Buffer.from('SYNTHETIC_NORMALIZED_BYTES')),true);
  assert.equal(observed.url,'https://api.openai.com/v1/moderations');
  const body=JSON.parse(observed.options.body);assert.equal(body.model,'omni-moderation-latest');assert.deepEqual(Object.keys(body),['model','input']);
  assert.match(body.input[0].image_url.url,/^data:image\/webp;base64,/);
  assert.equal(createModeration('TEST_KEY','unknown'),null);assert.equal(createModeration('','reject-flagged-v1'),null);
});
test('Flagged, contradictory, malformed, oversized, rate-limited and unavailable moderation fails closed',async()=>{
  const image=Buffer.from('SYNTHETIC');
  for(const value of [{flagged:true,categories:{sexual:true}},{flagged:false,categories:{sexual:true}}]){
    const adapter=createModeration('TEST_KEY','reject-flagged-v1',async()=>Response.json({model:'omni-moderation-latest',results:[value]}));assert.equal(await adapter(image),false);
  }
  for(const body of [{}, {model:'omni-moderation-latest',results:[{flagged:false,categories:{}}]}]){
    const adapter=createModeration('TEST_KEY','reject-flagged-v1',async()=>Response.json(body));await assert.rejects(adapter(image),e=>e.code==='SERVICE_UNAVAILABLE');
  }
  for(const [status,code] of [[429,'RATE_LIMITED'],[500,'SERVICE_UNAVAILABLE']])await assert.rejects(createModeration('TEST_KEY','reject-flagged-v1',async()=>new Response('',{status}))(image),e=>e.code===code);
  await assert.rejects(createModeration('TEST_KEY','reject-flagged-v1',async()=>new Response('X'.repeat(65537)))(image),e=>e.code==='SERVICE_UNAVAILABLE');
  await assert.rejects(createModeration('TEST_KEY','reject-flagged-v1',async()=>{throw Error('SECRET_SHOULD_NOT_SURFACE');})(image),e=>e.code==='SERVICE_UNAVAILABLE'&&!e.message.includes('SECRET'));
});
