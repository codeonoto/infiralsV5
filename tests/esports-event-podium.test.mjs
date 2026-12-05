import test from 'node:test';import assert from 'node:assert/strict';
import {competitionStandingsFinishes,eventPodiumRows,withArchivedSmashFinish} from '../src/lib/esports/event-podium.ts';
const teams=[{id:'ak',team:'AK Gold',rank:1,points:94},{id:'4k',team:'4K',rank:2,points:88},{id:'wolves',team:'Wolves',rank:3,points:86}];
const event=()=>({checkpoint:{teams,smashRule:{enabled:true,championTeamId:'wolves',threshold:67}},archive:{stages:[]}});
test('event cards put the confirmed Smash winner first without changing scores',()=>{const e=event(),before=structuredClone(e);const rows=eventPodiumRows(e);assert.deepEqual(rows.map(r=>r.team.id),['wolves','ak','4k']);assert.equal(rows[0].champion,true);assert.equal(rows[0].team.points,86);assert.deepEqual(e,before);});
test('catalog cards can resolve final-stage Smash metadata, but never invent a winner',()=>{const e=event();e.checkpoint.smashRule={enabled:false};e.archive.stages=[{smash:{championTeamId:'wolves',threshold:67}}];assert.equal(eventPodiumRows(e)[0].team.id,'wolves');e.archive.stages[0].smash.championTeamId='unknown';assert.equal(eventPodiumRows(e)[0].team.id,'ak');assert.ok(eventPodiumRows(e).every(row=>!row.champion));});
test('ordinary completed cards keep their standings order',()=>{const e=event();e.checkpoint.smashRule={enabled:false};assert.deepEqual(eventPodiumRows(e).map(r=>r.team.id),['ak','4k','wolves']);});

test('overview badges reuse the event finish without changing the recorded points order', () => {
  const final = { stageId:'final', rows:teams.map(team => ({teamId:team.id,rank:team.rank,points:team.points})) };
  const saved = { status:'completed', stages:[{id:'groups'},{id:'final'}], smashChampionTeamId:'wolves', standings:[final],
    teams:teams.map(team => ({id:team.id,name:team.team})) };
  const finishes = competitionStandingsFinishes(saved,final);
  assert.deepEqual(finishes.map(({teamId,rank,smashWinner}) => [teamId,rank,smashWinner]), [['wolves',1,true],['ak',2,false],['4k',3,false]]);
  assert.equal(final.rows[0].teamId,'ak');
  assert.deepEqual(competitionStandingsFinishes(saved,{...final,stageId:'groups'}),[]);
  assert.deepEqual(competitionStandingsFinishes(saved,{...final,scorecardsOnly:true}),[]);
  assert.deepEqual(competitionStandingsFinishes(saved,{...final,lobby:'A'}),[]);
  assert.deepEqual(competitionStandingsFinishes({...saved,status:'ongoing'},final),[]);
});

test('listings and details can reuse the archived Smash finish from the same published event', () => {
  const previous = {...event(),id:'archive',game:'pubgm',podium:[{rank:1,teamId:'wolves'}]};
  const saved = {status:'completed',game:'pubgm',legacyId:'archive',teams:[{id:'wolves'}]};
  const matched = withArchivedSmashFinish(saved,previous);
  assert.equal(matched.smashChampionTeamId,'wolves');
  assert.deepEqual(matched.podium,previous.podium);
  assert.equal(saved.smashChampionTeamId,undefined);
  assert.equal(withArchivedSmashFinish(saved,{...previous,id:'other'}),saved);
  const explicit = {...saved,awards:[{title:'Smash Winner',recipientTeamId:'confirmed'}]};
  assert.equal(withArchivedSmashFinish(explicit,previous),explicit);
});
