import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pollAcceptsVote,publishedPoll} from '../src/lib/content/poll-policy.ts';
import {readPoll,resetPollsForTests} from '../src/lib/content/poll-store.ts';

const state={user:'account-a',rows:[]};
globalThis.__securityPollState=state;
const moduleURL=source=>'data:text/javascript,'+encodeURIComponent(source);
registerHooks({resolve(specifier,context,nextResolve){
  if(specifier==='@/lib/accounts/signed-in')return {url:moduleURL('export async function accountSessionUserId(){return globalThis.__securityPollState.user;}'),shortCircuit:true};
  if(specifier==='@/lib/content/published-workspace')return {url:moduleURL('export async function publicWorkspace(){return {published:globalThis.__securityPollState.rows};}'),shortCircuit:true};
  if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+(specifier.endsWith('.mjs')?'':'.ts'),import.meta.url).href,context);
  return nextResolve(specifier,context);
}});
const route=await import('../src/app/api/content/polls/[pollId]/route.ts');
const poll={id:'security-poll',type:'poll',question:'Choose?',options:[{id:'yes',label:'Yes'},{id:'no',label:'No'}]};
const context={params:Promise.resolve({pollId:poll.id})};
const rows=block=>[{article:{sections:[{blocks:[block],children:[]}]}}];
function request(body={optionId:'yes'},headers={}) {
  return new Request('http://localhost:3100/api/content/polls/security-poll',{method:'POST',headers:{host:'infirals.in',origin:'https://infirals.in','content-type':'application/json',...headers},body:JSON.stringify(body)});
}
test('only published unambiguous polls, registered options and unexpired votes are allowed',()=>{
  assert.equal(publishedPoll([],poll.id),null);
  assert.equal(publishedPoll([...rows(poll),...rows(poll)],poll.id),null);
  assert.equal(pollAcceptsVote(poll,'invented'),false);
  assert.equal(pollAcceptsVote({...poll,expiresEnabled:true,expiresAt:'invalid'},'yes'),false);
  assert.equal(pollAcceptsVote({...poll,expiresEnabled:true,expiresAt:'2026-01-01T00:00'},'yes',Date.parse('2026-01-01')),false);
});
test('server rejects missing/foreign origins, unpublished polls, fake options, expiry and oversized bodies',async()=>{
  process.env.MEMBER_PROFILE_ORIGIN='https://infirals.in';state.rows=rows(poll);state.user='account-a';
  for(const headers of [{origin:''},{origin:'https://other.test'},{origin:'http://infirals.in'},{'sec-fetch-site':'cross-site'},{host:'other.test','x-forwarded-host':'infirals.in'}])assert.equal((await route.POST(request(undefined,headers),context)).status,403);
  assert.equal((await route.POST(request({optionId:'invented'}),context)).status,400);
  assert.equal((await route.POST(request({optionId:'yes',extra:'x'.repeat(2000)}),context)).status,400);
  state.rows=[];assert.equal((await route.POST(request(),context)).status,404);
  state.rows=rows({...poll,expiresEnabled:true,expiresAt:'2020-01-01T00:00'});assert.equal((await route.POST(request(),context)).status,400);
  state.rows=rows(poll);state.user=null;assert.equal((await route.POST(request(),context)).status,401);
});
test('changing or removing the voter cookie cannot give the same account another vote',async()=>{
  resetPollsForTests();state.rows=rows(poll);state.user='account-a';
  for(const cookie of ['infirals_poll_voter='+('a'.repeat(32)),'infirals_poll_voter='+('b'.repeat(32)),'']) {
    const response=await route.POST(request(undefined,{cookie}),context);
    assert.equal(response.status,200);assert.equal((await response.json()).total,1);
    assert.match(response.headers.get('cache-control'),/private, no-store/);
  }
  state.user='account-b';assert.equal((await (await route.POST(request(),context)).json()).total,2);
  state.user=null;
  const publicResult=await route.GET(new Request('https://infirals.in/api/content/polls/security-poll'),context);
  assert.equal((await publicResult.json()).voted,null);
});
test('prototype property names do not select inherited poll records',async()=>{
  assert.deepEqual(await readPoll('constructor',''),{counts:{},total:0,voted:null});
});
