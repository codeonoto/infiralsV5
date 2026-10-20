import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionReturnResponse} from '../src/lib/member-profile/connections.mjs';
test('authorized connection redirects to the correct profile panel and resumes only the server flow identifier',()=>{
 const id='10000000-0000-4000-8000-000000000001',response=connectionReturnResponse('http://localhost:3001','youtube',id),target=new URL(response.headers.get('location'));
 assert.equal(response.status,303);assert.equal(target.origin,'http://localhost:3001');assert.equal(target.pathname,'/account/connection-complete');assert.equal(target.searchParams.get('section'),'public-profile');assert.equal(target.searchParams.get('panel'),'connections');assert.equal(target.searchParams.get('connectionProvider'),'youtube');assert.equal(target.searchParams.get('connectionFlow'),id);assert.equal(target.searchParams.has('code'),false);assert.equal(target.searchParams.has('state'),false);assert.equal(response.headers.get('referrer-policy'),'no-referrer');assert.equal(response.headers.get('cache-control'),'no-store');
});
test('cancelled or invalid authorization returns to the same panel for retry without a flow',()=>{
 const response=connectionReturnResponse('http://localhost:3001','twitch'),target=new URL(response.headers.get('location'));
 assert.equal(response.status,303);assert.equal(target.searchParams.get('panel'),'connections');assert.equal(target.searchParams.get('connectionResult'),'failed');assert.equal(target.searchParams.has('connectionFlow'),false);
});
