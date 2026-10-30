import test from 'node:test';
import assert from 'node:assert/strict';
import {backfillNationalityTree,nationalityMap,withoutNationalities} from '../scripts/esports/team-nationality-backfill-model.mjs';
const entries=[{game:'ffmax',name:'Titan Esports Club',countryCode:'BD',source:'https://example.com/ff'},{game:'pubgm',name:'Titan Esports Club',countryCode:'CN',source:'https://example.com/pubgm'}];
const team={id:'titan',name:'Titan Esports Club',logoSrc:'/titan.png',seed:1,roster:[{id:'player',name:'Player'}],points:123};
test('metadata backfill is game-specific, preserves scores and rosters, and does not mutate originals',()=>{
 const map=nationalityMap(entries),original={event:{archive:{teams:[team]}},note:'Existing update'};
 const ff=backfillNationalityTree(original,'ffmax',map),pubg=backfillNationalityTree(original,'pubgm',map);
 assert.equal(ff.value.event.archive.teams[0].countryCode,'BD');assert.equal(pubg.value.event.archive.teams[0].countryCode,'CN');
 assert.deepEqual(withoutNationalities(ff.value),original);assert.equal(team.countryCode,undefined);
 assert.equal(backfillNationalityTree(ff.value,'ffmax',map).changes,0);
});
test('backfill preserves recorded countries, reports conflicts and leaves placeholders unknown',()=>{
 const result=backfillNationalityTree([{...team,countryCode:'IN'},{...team,id:'new',name:'New team'}],'ffmax',nationalityMap(entries));
 assert.equal(result.changes,0);assert.equal(result.value[0].countryCode,'IN');assert.deepEqual(result.conflicts,['ffmax:Titan Esports Club']);assert.deepEqual(result.missing,['ffmax:New team']);
});
test('manifest rejects contradictory aliases before touching a database',()=>{
 assert.throws(()=>nationalityMap([...entries,{...entries[0],name:'TITAN ESPORTS CLUB',countryCode:'CN'}]),/Conflicting/);
});
