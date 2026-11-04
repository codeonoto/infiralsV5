import test from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s.startsWith('@/'))return next(new URL('../src/'+s.slice(2)+'.ts',import.meta.url).href,c);return next(s,c);}});
const {validateStudioDocument,projectStudioEvent}=await import('../src/lib/esports/studio-model.ts');
const {pubgmFinalPlayerStatistics}=await import('../src/lib/esports/pubgm-statistics.ts');
const {esportsRoute}=await import('../src/lib/esports/section-navigation.ts');
function fixture(){return {version:1,status:'upcoming',stageId:'final',matches:[],liveUntil:null,podiumVerified:false,awardsVerified:false,scheduleVerified:false,sourceUrl:'https://example.com/results',note:'Verified source totals',event:{id:'test',game:'bgmi',name:'Test event',slug:'test',startsOn:'2026-11-01',endsOn:'2026-11-02',prizePoolInr:0,teamPrizePoolInr:0,awardPrizePoolInr:0,podium:[],awards:[],teamAwards:[],honoraryAwards:[],checkpoint:{teams:[],sources:[],broadcasts:[],matches:[],pastDays:[]},archive:{id:'test',teams:[{id:'one',name:'One',code:'ONE',seed:1,roster:[{id:'p1',name:'Player',role:'Player',isStaff:false,isIgl:false}],qualifications:[],prizeInr:0}],stages:[{id:'final',name:'Final',startsOn:'2026-11-01',endsOn:'2026-11-02',teamCount:1,matchCount:null,rules:[],groups:[]}],matches:[],players:[],maps:[],placementPoints:{},tieBreakers:[],organizers:[],partners:[],sources:[],teamPrizes:[],mode:'Squad',environment:'Offline',season:2026}},playerStatistics:{sourceUrl:'https://example.com/results',checkedAt:'2026-11-03T00:00:00Z',totals:{stageId:'final',complete:true,rows:[{id:'p1',teamId:'one',name:'Player',rank:1,played:18,finish:45,damage:null,knocks:null,assists:null}]}}};}
test('sourced player totals survive projection without invented match-level statistics',()=>{
 const document=fixture();assert.deepEqual(validateStudioDocument(document),[]);
 const event=projectStudioEvent(document);assert.equal(event.archive.playerTotals.rows[0].finish,45);assert.equal(pubgmFinalPlayerStatistics(event)[0].finish,45);assert.equal(event.archive.players.length,0);
 const unsafe=structuredClone(document);unsafe.playerStatistics.totals.rows[0].id='not-registered';assert.ok(validateStudioDocument(unsafe).some(e=>e.includes('player totals')));
});
test('BGMI lineups route is recognized',()=>assert.deepEqual(esportsRoute(['lineups']),{view:'lineups'}));

const {archivePlayerStats,initialArchiveFilters}=await import('../src/lib/esports/event-archive.ts');
const {rankPlayerStatistics}=await import('../src/lib/esports/archive-statistics.ts');
test('archive table uses sourced totals without inventing breakdowns or zero counts',()=>{
 const doc=fixture();Object.assign(doc.playerStatistics.totals.rows[0],{max:7,fivePlus:2});
 const a=projectStudioEvent(doc).archive;const filters=initialArchiveFilters(a);
 const rows=archivePlayerStats(a,[],filters);assert.equal(rows.length,1);assert.equal(rows[0].max,7);assert.equal(rows[0].fivePlus,2);assert.equal(rows[0].zero,null);assert.equal(rows[0].average,2.5);assert.equal(rows[0].contribution,100);
 assert.equal(rankPlayerStatistics(rows,'zero')[0].statisticsRank,null);
 for(const key of ['day','map','group'])assert.equal(archivePlayerStats(a,[],{...filters,[key]:'specific'}).length,0);
 assert.equal(archivePlayerStats(a,[],{...filters,teamId:'other'}).length,0);
 const invalid=structuredClone(doc);invalid.playerStatistics.totals.rows[0].max=-1;assert.ok(validateStudioDocument(invalid).length);
});
