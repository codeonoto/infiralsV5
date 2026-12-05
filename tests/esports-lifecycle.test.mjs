import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCompetition,validateCompetition} from '../src/lib/esports/automation-model.mjs';
import {competitionLifecycle,sourceLifecycle} from '../src/lib/esports/automation-lifecycle.mjs';

test('Studio visibility changes neither the event phase nor the live confirmation window', () => {
  const draft = event();
  sourceLifecycle(draft, 'ongoing', urls.bgmi, now, 'final');
  draft.liveUntil = '2026-11-13T12:15:00Z';
  assert.equal(competitionLifecycle(draft, now).matchLive, true);
  draft.liveFeed = { enabled: true, showLiveBadge: false };
  assert.equal(competitionLifecycle(draft, now).feedVisible, true);
  assert.equal(competitionLifecycle(draft, now).matchLive, false);
  draft.liveFeed = { enabled: false, showLiveBadge: false };
  assert.equal(competitionLifecycle(draft, now).feedVisible, false);
  assert.equal(competitionLifecycle(draft, now).phase, 'ongoing');
  draft.liveFeed = { enabled: true, showLiveBadge: true };
  assert.equal(competitionLifecycle(draft, '2026-11-13T12:16:00Z').matchLive, false);
  sourceLifecycle(draft, 'completed', urls.bgmi, later);
  assert.equal(competitionLifecycle(draft, later).feedVisible, false);
});
import {AutomationStore} from '../src/lib/esports/automation-store.mjs';
import {processSource} from '../scripts/esports/source-worker.mjs';
import {syncLegacy} from '../src/lib/esports/automation-legacy.mjs';
import {esportsamazeResults} from '../src/lib/esports/source-adapters.mjs';
import {evidenceDetails} from '../scripts/esports/automation-worker.mjs';

const now='2026-11-13T12:00:00.000Z',later='2026-11-13T12:11:00.000Z';
const urls={bgmi:'https://esportsamaze.com/bgmi/tournaments/test-2026/standings',pubg:'https://pubgesports.com/en/tournament/183',pubgm:'https://esports.pubgmobile.com/',ffmax:'https://esports.ff.garena.co.id/pertandingan',valorant:'https://valorantesports.com/en-US/results/1/stage/2',cs2:'https://blast.tv/cs/tournaments/test-2026',codm:'https://playmobile.gg/game/codm/tournaments/test-2026'};
function event(game='bgmi'){
  const d=emptyCompetition(game,'Test Championship 2026','2026-11-13','2026-11-15');
  d.sources=[{url:urls[game],label:'Event source',checkedAt:now}];d.evidence=[{field:'Event',quote:d.name,sourceUrl:urls[game]}];
  d.teams=['a','b'].map(id=>({id,name:id.toUpperCase(),roster:[]}));d.stages=[{id:'final',name:'Final',format:'Source format',rules:[]}];d.coverage='partial';return d;
}
const flight=value=>`<script>self.__next_f.push(${JSON.stringify([1,'0:'+JSON.stringify(value)+'\n'])})</script>`;

test('all seven games open an event feed during their schedule without inventing a live match',()=>{
  for(const game of Object.keys(urls)){const d=event(game),s=competitionLifecycle(d,now);assert.equal(s.feedVisible,true);assert.equal(s.matchLive,false);assert.equal(s.phase,'ongoing');assert.equal(competitionLifecycle(d,'2026-11-12T10:00:00Z').feedVisible,false);}
});
test('source-confirmed closure hides the feed, retains archived results and overrides a live lease',()=>{
  const d=event();d.liveUntil='2026-11-13T12:15:00Z';sourceLifecycle(d,'ongoing',urls.bgmi,now,'final');assert.equal(competitionLifecycle(d,now).matchLive,true);
  sourceLifecycle(d,'completed',urls.bgmi,later);assert.equal(d.liveUntil,null);assert.equal(competitionLifecycle(d,later).feedVisible,false);assert.equal(competitionLifecycle(d,later).phase,'completed');
  assert.throws(()=>sourceLifecycle(d,'completed','https://example.com',now),/registered/);
});
test('stale match leases and event windows close without fabricating final results',()=>{
  const d=event();sourceLifecycle(d,'ongoing',urls.bgmi,now);d.liveUntil='2026-11-13T12:15:00Z';assert.equal(competitionLifecycle(d,'2026-11-13T12:16:00Z').matchLive,false);
  const closed=competitionLifecycle(d,'2026-11-18T12:00:00Z');assert.equal(closed.phase,'schedule-ended');assert.equal(closed.feedVisible,false);assert.equal(d.status,'ongoing');
  d.startsOn=null;d.endsOn=null;d.status='unverified';delete d.lifecycle;d.liveUntil=null;d.fixtures=[{id:'f',stageId:'final',startsAt:now,label:'Final',sourceUrl:urls.bgmi}];assert.equal(competitionLifecycle(d,now).feedVisible,true);assert.equal(competitionLifecycle(d,'2026-11-15T12:00:00Z').feedVisible,false);
});
test('fixture-only event windows survive trimmed feeds and catalog summaries, then close on time',()=>{
  const d=event('ffmax');d.startsOn=null;d.endsOn=null;d.fixtures=[{id:'f1',stageId:'final',startsAt:now,label:'Opening',sourceUrl:urls.ffmax},{id:'f2',stageId:'final',startsAt:'2026-11-20T12:00:00Z',label:'Final',sourceUrl:urls.ffmax}];d.lifecycle=competitionLifecycle(d,now);
  const summary={...d,fixtures:undefined,teams:undefined,stages:undefined};assert.equal(competitionLifecycle(summary,'2026-11-18T12:00:00Z').feedVisible,true);assert.equal(competitionLifecycle(summary,'2026-11-22T12:00:00Z').feedVisible,false);
});
test('an old start date with no end date does not imply an event is still ongoing',()=>{
  const d=event();d.startsOn='2026-01-01';d.endsOn=null;assert.equal(competitionLifecycle(d,now).feedVisible,false);sourceLifecycle(d,'ongoing',urls.bgmi,now);assert.equal(competitionLifecycle(d,now).feedVisible,true);
});
test('historical sources get their second stability observation without waiting a full day',()=>{
  const s=new AutomationStore(':memory:');try{const d=event();s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true});const id=s.registerSource({game:'bgmi',eventId:d.id,url:urls.bgmi,adapter:'esportsamaze',pollMinutes:1440},now),job=s.claimSource(now);s.finishSource(job,{state:'stabilizing',now});assert.equal(Date.parse(s.source(id).nextCheck)-Date.parse(now),600000);}finally{s.close();}
});
test('automatic discovery retries failed historical months daily and refreshes older coverage weekly',()=>{
  const s=new AutomationStore(':memory:');try{s.configure({...s.config(),enabled:true,automaticMode:true,games:['bgmi']},'owner');s.seed();s.db.prepare("UPDATE jobs SET state='scanned',checked_at='2026-11-05T12:00:00Z'").run();s.db.prepare("UPDATE jobs SET state='held',checked_at='2026-11-12T13:00:00Z' WHERE period='2026-02'").run();s.db.prepare("UPDATE jobs SET state='held',checked_at='2026-11-12T10:00:00Z' WHERE period='2026-01'").run();s.schedule(now);assert.equal(s.db.prepare("SELECT state FROM jobs WHERE period='2026-01'").get().state,'queued');assert.equal(s.db.prepare("SELECT state FROM jobs WHERE period='2026-02'").get().state,'held');assert.equal(s.db.prepare("SELECT state FROM jobs WHERE period='2026-03'").get().state,'queued');}finally{s.close();}
});
test('public feeds contain published data only and omit player payloads; images keep automation enabled',()=>{
  const s=new AutomationStore(':memory:');try{
    const d=event();d.teams[0].roster=[{id:'p',name:'Player',role:'Player'}];d.lifecycle={...competitionLifecycle(d,now)};
    let r=s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true,publish:true,now});
    const signature=s.publicationSignature(d.game);r=s.updateMedia(d.id,r.revision,{logoSrc:'/api/esports/media/test.webp',teamLogos:{a:'/logo.webp'}},'editor');assert.equal(r.managed,true);assert.equal(r.locked,false);assert.notEqual(s.publicationSignature(d.game),signature);
    r=s.write({...r.draft,prizePool:'USD 10'},{actor:'worker',revision:r.revision,automated:true,verifiedAdapter:true});assert.equal(s.publishedFeeds('bgmi',now)[0].published.prizePool,null);assert.equal(s.publishedFeeds('bgmi',now)[0].published.teams[0].roster.length,0);assert.equal(s.publishedFeeds('bgmi',now)[0].published.evidence.length,0);assert.equal(s.record(d.id).draft.media.logoSrc,'/api/esports/media/test.webp');
    assert.throws(()=>s.updateMedia(d.id,r.revision,{logoSrc:'//evil.example/image'},'editor'),/saved site paths/);
    assert.equal(s.publishedRecord(d.id,'cs2'),null);
    sourceLifecycle(r.draft,'completed',urls.bgmi,later);s.write(r.draft,{actor:'worker',revision:r.revision,automated:true,verifiedAdapter:true,publish:true,now:later});assert.equal(s.publishedFeeds('bgmi',later).length,0);assert.ok(s.publishedRecord(d.id,'bgmi'));
  }finally{s.close();}
});
test('automatic mode publishes validated stable corrections, retains history and holds impossible scores',async()=>{
  const s=new AutomationStore(':memory:');try{
    const d=event('pubg');s.configure({...s.config(),automaticMode:true,autoPublishResults:true},'owner');s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true,publish:true,now});
    const id=s.registerSource({game:'pubg',eventId:d.id,url:urls.pubg,adapter:'pubg',context:{tournamentId:183},pollMinutes:5},now);assert.equal(s.source(id).autoPublish,true);
    const root={currentTournament:{tournamentId:183},activeMatchBigId:1,matchBigFilterList:[{value:1,label:'Final'}],rankingState:{rankingList:[{teamId:1,teamDisplayTitle:'A',rank:1,place:10,kill:3,total:13,wwcd:1}]}};
    let moment=Date.parse(now);async function poll(){const at=new Date(moment).toISOString();s.requestCheck(id,at);const job=s.claimSource(at);const result=await processSource(s,job,{request:async()=>new Response(`<script>window.__NUXT__=${JSON.stringify({fetch:{source:root}})}</script>`,{headers:{'Content-Type':'text/html'}}),now:at});s.finishSource(job,{now:at});moment+=11*60000;return result;}
    await poll();assert.equal((await poll()).state,'published');assert.equal(s.record(d.id).published.standings[0].rows[0].points,13);
    root.rankingState.rankingList[0].kill=4;root.rankingState.rankingList[0].total=14;await poll();assert.equal(s.record(d.id).published.standings[0].rows[0].points,13);assert.equal((await poll()).state,'published');assert.equal(s.record(d.id).published.standings[0].rows[0].points,14);assert.ok(s.history(d.id).length>=3);
    root.rankingState.rankingList[0].total=99;await assert.rejects(poll,/arithmetic/);assert.equal(s.record(d.id).published.standings[0].rows[0].points,14);
  }finally{s.close();}
});
test('original Studio image edits do not lock source updates; data edits still do',()=>{
  const s=new AutomationStore(':memory:');try{const e={id:'original-2026',game:'bgmi',name:'Original 2026',startsOn:'2026-03-01',endsOn:'2026-03-03',scheduled:{game:'bgmi',status:'Upcoming'},logoSrc:'/old.webp'},snapshot={catalog:[e],published:[],deleted:[]};syncLegacy(s,snapshot,now);e.logoSrc='/new.webp';assert.equal(syncLegacy(s,snapshot,later).held,0);assert.equal(s.record(e.id).locked,false);e.prizePool='USD 10';assert.equal(syncLegacy(s,snapshot,later).held,1);assert.equal(s.record(e.id).locked,true);}finally{s.close();}
});
test('automatic AI details require event-scoped quotes and cannot alter the score participant graph',()=>{
  const d=event(),page=d.name+' organized by Organizer. '+d.name+' https://youtube.com/watch?v=real. Other event has Team Elsewhere.';
  const out=evidenceDetails(d,{eventName:d.name,details:[{kind:'organizer',value:'Organizer',quote:d.name+' organized by Organizer.'},{kind:'team',value:'Team Elsewhere',quote:'Other event has Team Elsewhere.'},{kind:'broadcast',value:'https://youtube.com/watch?v=real',quote:d.name+' https://youtube.com/watch?v=real.'}]},urls.bgmi,page,now,true);
  assert.equal(out.organizer,'Organizer');assert.equal(out.teams.length,2);assert.equal(out.broadcasts.length,1);assert.deepEqual(validateCompetition(out),[]);
});
test('BGMI imports explicit per-match eliminations and preserves existing player IDs without invented damage',()=>{
  const d=event();d.teams[0].sourceIds={[urls.bgmi]:'raw-a'};d.teams[0].roster=[{id:'old-player',name:'Player',role:'Player'}];d.brMatches=[{id:'match-1',stageId:'final',startsAt:now,map:'Erangel',sourceUrl:urls.bgmi,sourceIds:{[urls.bgmi]:'raw-m'},results:[{teamId:'a',placement:1,eliminations:3,points:13},{teamId:'b',placement:2,eliminations:2,points:8}]}];
  const url=urls.bgmi.replace('/standings','/statistics'),root={playerRows:[{gameSlug:'bgmi',playerId:'p',ign:'Player',teamId:'raw-a',teamName:'A',matchStats:{'raw-m':{playerElims:2,damage:0}}}],teamRows:[]};
  const out=esportsamazeResults(flight([{slug:'test-2026',game:'bgmi'},root]),d,url,{slug:'test-2026',view:'statistics'},now);assert.equal(out.statistics[0].playerId,'old-player');assert.deepEqual(out.statistics[0].metrics,{eliminations:2});root.playerRows[0].matchStats['raw-m'].playerElims=4;assert.throws(()=>esportsamazeResults(flight([{slug:'test-2026',game:'bgmi'},root]),d,url,{slug:'test-2026',view:'statistics'},now),/contradict/);
});
test('inventory closure never leaks a newer private score draft into the public record',()=>{
  const s=new AutomationStore(':memory:');try{
    s.configure({...s.config(),automaticMode:true,autoPublishResults:true},'owner');
    const d=event();let r=s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true,publish:true,now});
    r=s.write({...r.draft,prizePool:'Private pending correction'},{actor:'worker',revision:r.revision,automated:true,verifiedAdapter:true,now});
    s.registerSource({game:'bgmi',eventId:null,url:'https://esportsamaze.com/bgmi/tournaments',adapter:'inventory-esportsamaze'},now);const job=s.claimSource(now);
    const incoming=structuredClone(d);sourceLifecycle(incoming,'completed',urls.bgmi,now);s.publishEventState(d.id,r.revision,incoming,job,now);
    assert.equal(s.record(d.id).published.status,'completed');assert.equal(s.record(d.id).published.prizePool,null);assert.equal(s.record(d.id).draft.prizePool,'Private pending correction');
  }finally{s.close();}
});
test('inventory can publish calendar-only facts while keeping unconfirmed detailed data private',()=>{
  const s=new AutomationStore(':memory:');try{
    const d=event();d.prizePool='Private unconfirmed correction';const r=s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true,now});s.configure({...s.config(),automaticMode:true,autoPublishCalendar:true},'owner');
    s.registerSource({game:'bgmi',url:'https://esportsamaze.com/bgmi/tournaments',adapter:'inventory-esportsamaze'},now);const job=s.claimSource(now),calendar=emptyCompetition('bgmi',d.name,d.startsOn,d.endsOn);calendar.sources=d.sources;calendar.evidence=d.evidence;s.publishEventState(d.id,r.revision,calendar,job,now);
    assert.equal(s.record(d.id).published.coverage,'calendar');assert.equal(s.record(d.id).published.prizePool,null);assert.equal(s.record(d.id).published.teams.length,0);assert.equal(s.record(d.id).draft.prizePool,'Private unconfirmed correction');
  }finally{s.close();}
});
test('source postponements update automatic schedules without replacing results or leaving a LIVE lease',async()=>{
  const s=new AutomationStore(':memory:');try{
    const d=event();sourceLifecycle(d,'ongoing',urls.bgmi,now);d.liveUntil='2026-11-13T12:15:00Z';s.write(d,{actor:'worker',revision:0,automated:true,verifiedAdapter:true,publish:true,now});s.configure({...s.config(),automaticMode:true,autoPublishResults:true,autoPublishCalendar:true},'owner');
    s.registerSource({game:'bgmi',url:'https://esportsamaze.com/bgmi/tournaments',adapter:'inventory-esportsamaze'},now);const job=s.claimSource(now);
    const html=flight({slug:'test-2026',name:d.name,id:'source-tournament',game:{slug:'bgmi'},startDate:'2026-11-20',endDate:'2026-11-22',status:'UPCOMING'});
    await processSource(s,job,{request:async()=>new Response(html,{headers:{'Content-Type':'text/html'}}),now});
    const result=s.record(d.id);assert.equal(result.published.startsOn,'2026-11-20');assert.equal(result.draft.endsOn,'2026-11-22');assert.equal(result.published.teams.length,2);assert.equal(result.published.liveUntil,null);assert.equal(s.publishedFeeds('bgmi',now).length,0);
  }finally{s.close();}
});
test('BGMI displayed standings retain source tie order and must match one full stage score scope',()=>{
  const d=event(),root={tournamentSlug:'test-2026',teams:{a:{name:'A',slug:'a',gameSlug:'bgmi'},b:{name:'B',slug:'b',gameSlug:'bgmi'}},stages:[{stageName:'Final'}],matches:[{id:'m',stageName:'Final',mapName:'Erangel',matchNumber:1,scheduledAt:now,status:'COMPLETED',results:[{teamId:'a',rank:1,wwcd:true,placePoints:10,elimsPoints:0,totalPoints:10},{teamId:'b',rank:2,wwcd:false,placePoints:6,elimsPoints:4,totalPoints:10}]}]};
  const table=`<table><tr>${['#','Squad','MP','WWCD','Elims','Place','Total'].map(v=>'<th>'+v+'</th>').join('')}</tr><tr><td>1</td><td><a href='/bgmi/teams/b'>B</a></td><td>1</td><td>—</td><td>4</td><td>6</td><td>10</td></tr><tr><td>2</td><td><a href='/bgmi/teams/a'>A</a></td><td>1</td><td>1</td><td>0</td><td>10</td><td>10</td></tr></table>`;
  const out=esportsamazeResults(flight(root)+table,d,urls.bgmi,{slug:'test-2026'},now);assert.equal(out.standings[0].rows[0].teamId,'esam-b');assert.equal(out.standings[0].rows[0].wins,null);assert.equal(out.brMatches[0].results[0].placement,1);
  assert.throws(()=>esportsamazeResults(flight(root)+table.replace('<td>4</td>','<td>5</td>'),d,urls.bgmi,{slug:'test-2026'},now),/scope/);
});
