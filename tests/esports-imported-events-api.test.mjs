import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { AutomationStore } from '../src/lib/esports/automation-store.mjs';
import { emptyCompetition } from '../src/lib/esports/automation-model.mjs';

// Stub only identity/connection boundaries. Exercise the real route, store and permissions.
const identityModule='data:text/javascript,'+encodeURIComponent('export async function studioActor(){return globalThis.esportsApiIdentity.actor} export function studioRepository(){return {authorization:async()=>globalThis.esportsApiIdentity}}');
const storeModule='data:text/javascript,'+encodeURIComponent('export async function withAutomationStore(read){return read(globalThis.esportsApiStore)}');
registerHooks({resolve(s,c,next){
  if(s==='@/lib/esports/studio-server'||s==='./studio-server'&&c.parentURL?.endsWith('/esports/staged-event-server.ts'))return {url:identityModule,shortCircuit:true};
  if(s==='@/lib/esports/automation-server')return {url:storeModule,shortCircuit:true};
  if(s.startsWith('@/')){const extension=s.endsWith('.mjs')?'':'.ts';return next(new URL('../src/'+s.slice(2)+extension,import.meta.url).href,c);}
  return next(s,c);
}});
process.env.NODE_ENV='production';process.env.ESPORTS_STUDIO_ENABLED='true';process.env.ESPORTS_STUDIO_ORIGIN='https://infirals.in';
const {GET,POST}=await import('../src/app/api/admin/esports/imported-events/route.ts');
const endpoint='https://infirals.in/api/admin/esports/imported-events';
function event(game,name){const d=emptyCompetition(game,name,'2026-03-01');const url=game==='pubg'?'https://pubgesports.com/en/event':'https://valorantesports.com/en/event';d.sources=[{url,label:'Official source',checkedAt:new Date().toISOString()}];d.evidence=[{field:'Dates',quote:name+' March 1, 2026',sourceUrl:url}];return d;}
function setup(){const s=globalThis.esportsApiStore=new AutomationStore(':memory:');globalThis.esportsApiIdentity={actor:'test-editor',role:'game_editor',gameIds:['pubg']};for(const d of [event('pubg','Public-scope event'),event('valorant','OTHER-DESK-PRIVATE')])s.write(d,{actor:'worker',revision:0,automated:true});return s;}
const post=(body,origin='https://infirals.in')=>POST(new Request(endpoint,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body)}));

test('imported-event summaries require identity and stay within game scope',async()=>{
  const s=setup();try{
    const allowed=await GET(new Request(endpoint+'?game=pubg'));assert.equal(allowed.status,200);const body=await allowed.json();assert.equal(body.records.length,1);assert.deepEqual(Object.keys(body),['records']);assert.equal(body.records[0].name,'Public-scope event');assert.equal('draft' in body.records[0],false);assert.equal(JSON.stringify(body).includes('OTHER-DESK-PRIVATE'),false);
    assert.equal((await GET(new Request(endpoint+'?game=valorant'))).status,403);
    const other=s.eventIndex('valorant')[0];assert.equal((await GET(new Request(endpoint+'?id='+other.id))).status,404);
    assert.equal((await post({action:'save'},'https://untrusted.example')).status,403);
    globalThis.esportsApiIdentity.actor=null;assert.equal((await GET(new Request(endpoint))).status,403);
  }finally{s.close();}
});
test('retired automation actions are rejected even for owners and stored proposals stay private',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('valorant')[0].id),sourceId=s.registerSource({game:'valorant',eventId:record.id,url:record.draft.sources[0].url,adapter:'ai'});
    s.propose(record.draft,'Private source proposal');
    globalThis.esportsApiIdentity={actor:'owner',role:'owner',gameIds:[]};
    for(const action of ['source-check','source-settings','configure','scan','backfill','retry','lock','resume','accept-proposal','link-duplicate']){
      assert.equal((await post({action,sourceId,id:record.id,revision:record.revision})).status,400,action);
    }
    const detail=await(await GET(new Request(`${endpoint}?id=${record.id}&proposal=1`))).json();
    assert.deepEqual(Object.keys(detail),['record','history']);
    assert.equal(detail.record.published,false);
    assert.equal('managed' in detail.record,false);
    assert.equal(s.proposals(record.id).length,1);
  }finally{s.close();}
});
test('real API preserves optimistic revisions and rejects malformed game data',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('pubg')[0].id);
    assert.equal((await post({action:'save',id:record.id,revision:record.revision+1,document:record.draft})).status,409);
    assert.equal((await post({action:'save',id:record.id,revision:record.revision,document:{...record.draft,game:'valorant'}})).status,400);
    assert.equal((await post({action:'save',id:record.id,revision:record.revision,document:{...record.draft,statistics:{invalid:true}}})).status,400);
    const saved=await post({action:'save',id:record.id,revision:record.revision,document:{...record.draft,venue:'Editor venue'}});assert.equal(saved.status,200);assert.equal(s.record(record.id).managed,false);
    const draft=await saved.json();
    assert.equal(draft.record.draft.venue,'Editor venue');
    assert.equal(draft.record.published,false);
    const publication=await post({action:'publish',id:record.id,revision:draft.record.revision,document:draft.record.draft});
    assert.equal(publication.status,200);
    const published=await publication.json();
    assert.equal(published.record.published,true);
    assert.equal(s.publishedRecord(record.id,'pubg').published.venue,'Editor venue');
    const removed=await post({action:'unpublish',id:record.id,revision:published.record.revision});
    assert.equal(removed.status,200);
    const unpublished=await removed.json();
    assert.equal(unpublished.record.published,false);
    assert.equal(s.publishedRecord(record.id,'pubg'),null);
    const restored=await post({action:'restore',id:record.id,revision:unpublished.record.revision,historyId:draft.history.at(-1).id});
    assert.equal(restored.status,200);
    const restoredDraft=await restored.json();
    assert.equal(restoredDraft.record.published,false);
    assert.equal(restoredDraft.record.draft.venue,record.draft.venue);
  }finally{s.close();}
});
test('image-only saves preserve event data, optimistic revisions and game permissions',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('pubg')[0].id),other=s.record(s.eventIndex('valorant')[0].id);
    assert.equal((await post({action:'media',id:other.id,revision:other.revision,media:{logoSrc:'/new.webp'}})).status,403);
    assert.equal((await post({action:'media',id:record.id,revision:record.revision+1,media:{logoSrc:'/new.webp'}})).status,409);
    assert.equal((await post({action:'media',id:record.id,revision:record.revision,media:{logoSrc:'/new.webp'}})).status,200);
    assert.equal(s.record(record.id).managed,true);assert.equal(s.record(record.id).draft.media.logoSrc,'/new.webp');
  }finally{s.close();}
});
