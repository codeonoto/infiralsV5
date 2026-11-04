import test from 'node:test';import assert from 'node:assert/strict';
import {eventPodiumRows} from '../src/lib/esports/event-podium.ts';
const teams=[{id:'ak',team:'AK Gold',rank:1,points:94},{id:'4k',team:'4K',rank:2,points:88},{id:'wolves',team:'Wolves',rank:3,points:86}];
const event=()=>({checkpoint:{teams,smashRule:{enabled:true,championTeamId:'wolves',threshold:67}},archive:{stages:[]}});
test('event cards put the confirmed Smash winner first without changing scores',()=>{const e=event(),before=structuredClone(e);const rows=eventPodiumRows(e);assert.deepEqual(rows.map(r=>r.team.id),['wolves','ak','4k']);assert.equal(rows[0].champion,true);assert.equal(rows[0].team.points,86);assert.deepEqual(e,before);});
test('catalog cards can resolve final-stage Smash metadata, but never invent a winner',()=>{const e=event();e.checkpoint.smashRule={enabled:false};e.archive.stages=[{smash:{championTeamId:'wolves',threshold:67}}];assert.equal(eventPodiumRows(e)[0].team.id,'wolves');e.archive.stages[0].smash.championTeamId='unknown';assert.equal(eventPodiumRows(e)[0].team.id,'ak');assert.ok(eventPodiumRows(e).every(row=>!row.champion));});
test('ordinary completed cards keep their standings order',()=>{const e=event();e.checkpoint.smashRule={enabled:false};assert.deepEqual(eventPodiumRows(e).map(r=>r.team.id),['ak','4k','wolves']);});
