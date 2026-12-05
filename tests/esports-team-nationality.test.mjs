import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { teamCountries } from '../src/lib/esports/team-countries.ts';
import { competitionShowsTeamFlags, normalizeTeamCountry, showTeamFlags } from '../src/lib/esports/team-nationality.ts';
import { parseStudioTeamImport, importStudioTeams } from '../src/lib/esports/studio-team-import.ts';
import { registerHooks } from 'node:module';
registerHooks({resolve(specifier,context,nextResolve){
 if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+'.ts',import.meta.url).href,context);
 return nextResolve(specifier,context);
}});
const { studioStandings } = await import('../src/lib/esports/studio-model.ts');
const { prepareStudioImport, importContext } = await import('../src/lib/esports/studio-import.ts');

const input=countryCode=>({id:'team-a',name:'Test team',code:'TEST',countryCode,logoSrc:'',roster:[]});
function document(){return {stageId:'final',matches:[],event:{archive:{teams:[],stages:[{id:'final',teamIds:['team-a'],groups:[]}],placementPoints:{}}}};}

test('country selection accepts supplied assets and rejects unsafe/unknown codes',()=>{
 assert.equal(normalizeTeamCountry(' in '),'IN');
 for(const value of ['ZZ','../us',null,123,'EU','UN'])assert.equal(normalizeTeamCountry(value),undefined);
 assert.ok(teamCountries.length>200);
 for(const country of teamCountries)assert.ok(existsSync(`public/assets/emoji/flags/${country.value.toLowerCase()}.svg`));
});
test('Indian-only and unrecorded tables hide flags, mixed events retain Indian flags too',()=>{
 assert.equal(showTeamFlags([{countryCode:'IN'},{countryCode:'IN'},{}]),false);
 assert.equal(showTeamFlags([{},{}]),false);
 assert.equal(showTeamFlags([{countryCode:'IN'},{countryCode:'TH'},{}]),true);
 assert.equal(showTeamFlags([{countryCode:'BR'},{countryCode:'BR'}]),true);
});
test('event flag settings override game defaults and country availability',()=>{
 const teams=[{countryCode:'IN'},{countryCode:'KR'}];
 assert.equal(competitionShowsTeamFlags({game:'bgmi',teams}),false);
 assert.equal(competitionShowsTeamFlags({game:'bgmi',teams,showTeamFlags:true}),true);
 assert.equal(competitionShowsTeamFlags({game:'pubgm',teams:[{countryCode:'IN'}]}),true);
 assert.equal(competitionShowsTeamFlags({game:'pubg',teams,showTeamFlags:false}),false);
 assert.equal(competitionShowsTeamFlags({game:'pubg',teams}),true);
 assert.equal(competitionShowsTeamFlags({game:'ffmax',teams}),true);
 assert.equal(competitionShowsTeamFlags({game:'valorant',teams:[{countryCode:'IN'}]}),false);
});
test('import, save round-trip and standings projection preserve team nationality',()=>{
 const teams=parseStudioTeamImport(JSON.stringify([input('th')]));
 assert.equal(teams[0].countryCode,'TH');
 const draft=document();importStudioTeams(draft,teams,true);
 const saved=JSON.parse(JSON.stringify(draft));
 const standings=studioStandings(saved);
 assert.equal(standings.length,1);assert.equal(standings[0].countryCode,'TH');
 assert.equal(standings[0].team,'Test team');
});
test('legacy teams stay unknown and invalid import nationality is rejected',()=>{
 assert.equal(parseStudioTeamImport(JSON.stringify([input(undefined)]))[0].countryCode,undefined);
 assert.throws(()=>parseStudioTeamImport(JSON.stringify([input('ZZ')])),/nationality/);
});

test('a legacy team update preserves the recorded nationality when its import omits it',()=>{
 const draft=document();
 Object.assign(draft,{version:1,status:'upcoming',sourceUrl:'',note:''});
 Object.assign(draft.event,{id:'test-event',slug:'test-event',name:'Test event',game:'pubgm',startsOn:'2026-10-01',endsOn:'2026-10-02',podium:[],awards:[],prizePoolInr:0,teamPrizePoolInr:0,awardPrizePoolInr:0,checkpoint:{broadcasts:[]}});
 Object.assign(draft.event.archive.stages[0],{name:'Final',startsOn:'2026-10-01',endsOn:'2026-10-02',matchCount:null,teamCount:1});
 draft.event.archive.teams=parseStudioTeamImport(JSON.stringify([input('TH')]));
 const envelope={schema:'infirals.esr.import.v1',kind:'teams',eventId:'test-event',stageId:'final',context:importContext(draft),sourceUrl:'https://example.com/teams',note:'Update team name from the source.',data:[{...input(undefined),name:'Updated team'}]};
 const result=prepareStudioImport(draft,'teams',JSON.stringify(envelope)).document;
 assert.equal(result.event.archive.teams[0].countryCode,'TH');
 assert.equal(result.event.archive.teams[0].name,'Updated team');
 assert.equal(draft.event.archive.teams[0].name,'Test team');
});
