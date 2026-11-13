import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { AutomationStore } from '../src/lib/esports/automation-store.mjs';
import { emptyCompetition } from '../src/lib/esports/automation-model.mjs';

// Stub only identity/connection boundaries. Exercise the real route, store and permissions.
const identityModule='data:text/javascript,'+encodeURIComponent('export async function studioActor(){return globalThis.esportsApiIdentity.actor} export function studioRepository(){return {authorization:async()=>globalThis.esportsApiIdentity}}');
const storeModule='data:text/javascript,'+encodeURIComponent('export async function withAutomationStore(read){return read(globalThis.esportsApiStore)}');
registerHooks({resolve(s,c,next){
  if(s==='@/lib/esports/studio-server')return {url:identityModule,shortCircuit:true};
  if(s==='@/lib/esports/automation-server')return {url:storeModule,shortCircuit:true};
  if(s.startsWith('@/')){const extension=s.endsWith('.mjs')?'':'.ts';return next(new URL('../src/'+s.slice(2)+extension,import.meta.url).href,c);}
  return next(s,c);
}});
process.env.NODE_ENV='production';process.env.ESPORTS_STUDIO_ENABLED='true';process.env.ESPORTS_STUDIO_ORIGIN='https://infirals.in';
const {GET,POST}=await import('../src/app/api/admin/esports/automation/route.ts');
function event(game,name){const d=emptyCompetition(game,name,'2026-03-01');const url=game==='pubg'?'https://pubgesports.com/en/event':'https://valorantesports.com/en/event';d.sources=[{url,label:'Official source',checkedAt:new Date().toISOString()}];d.evidence=[{field:'Dates',quote:name+' March 1, 2026',sourceUrl:url}];return d;}
function setup(){const s=globalThis.esportsApiStore=new AutomationStore(':memory:');globalThis.esportsApiIdentity={actor:'test-editor',role:'game_editor',gameIds:['pubg']};for(const d of [event('pubg','Public-scope event'),event('valorant','OTHER-DESK-PRIVATE')])s.write(d,{actor:'worker',revision:0,automated:true});return s;}
const post=(body,origin='https://infirals.in')=>POST(new Request('https://infirals.in/api/admin/esports/automation',{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body)}));

test('automation API requires identity, game scope and same-origin mutations',async()=>{
  const s=setup();try{
    const allowed=await GET(new Request('https://infirals.in/api/admin/esports/automation?game=pubg'));assert.equal(allowed.status,200);const body=await allowed.json();assert.equal(body.records.length,1);assert.deepEqual(body.runs,[]);assert.equal(JSON.stringify(body).includes('OTHER-DESK-PRIVATE'),false);
    assert.equal((await GET(new Request('https://infirals.in/api/admin/esports/automation?game=valorant'))).status,403);
    const other=s.eventIndex('valorant')[0];assert.equal((await GET(new Request('https://infirals.in/api/admin/esports/automation?id='+other.id))).status,404);
    assert.equal((await post({action:'configure',config:s.config()})).status,403);
    assert.equal((await post({action:'scan'},'https://untrusted.example')).status,403);
    globalThis.esportsApiIdentity.actor=null;assert.equal((await GET(new Request('https://infirals.in/api/admin/esports/automation'))).status,403);
  }finally{s.close();}
});
test('source actions and proposal reads cannot cross game boundaries',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('valorant')[0].id),sourceId=s.registerSource({game:'valorant',eventId:record.id,url:record.draft.sources[0].url,adapter:'ai'});
    s.propose(record.draft,'Private source proposal');
    assert.equal((await post({action:'source-check',sourceId})).status,403);
    assert.equal((await post({action:'source-settings',sourceId,settings:{enabled:false,autoPublish:false,pollMinutes:180}})).status,403);
    assert.equal((await GET(new Request(`https://infirals.in/api/admin/esports/automation?id=${record.id}&proposal=1`))).status,404);
    globalThis.esportsApiIdentity={actor:'owner',role:'owner',gameIds:[]};
    const detail=await(await GET(new Request(`https://infirals.in/api/admin/esports/automation?id=${record.id}`))).json();assert.equal(detail.proposals.length,1);assert.equal('document' in detail.proposals[0],false);
    const full=await(await GET(new Request(`https://infirals.in/api/admin/esports/automation?id=${record.id}&proposal=${detail.proposals[0].id}`))).json();assert.equal(full.proposal.document.name,'OTHER-DESK-PRIVATE');
  }finally{s.close();}
});
test('real API preserves optimistic revisions and rejects malformed game data',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('pubg')[0].id);
    assert.equal((await post({action:'save',id:record.id,revision:0,document:record.draft})).status,409);
    assert.equal((await post({action:'save',id:record.id,revision:record.revision,document:{...record.draft,statistics:{invalid:true}}})).status,400);
    const saved=await post({action:'save',id:record.id,revision:record.revision,document:{...record.draft,venue:'Editor venue'}});assert.equal(saved.status,200);assert.equal(s.record(record.id).managed,false);
    assert.equal((await post({action:'resume',id:record.id,revision:s.record(record.id).revision})).status,200);assert.equal(s.record(record.id).managed,true);
  }finally{s.close();}
});
test('image-only API saves preserve automation, optimistic revisions and game permissions',async()=>{
  const s=setup();try{
    const record=s.record(s.eventIndex('pubg')[0].id),other=s.record(s.eventIndex('valorant')[0].id);
    assert.equal((await post({action:'media',id:other.id,revision:other.revision,media:{logoSrc:'/new.webp'}})).status,403);
    assert.equal((await post({action:'media',id:record.id,revision:0,media:{logoSrc:'/new.webp'}})).status,409);
    assert.equal((await post({action:'media',id:record.id,revision:record.revision,media:{logoSrc:'/new.webp'}})).status,200);
    assert.equal(s.record(record.id).managed,true);assert.equal(s.record(record.id).draft.media.logoSrc,'/new.webp');
  }finally{s.close();}
});
