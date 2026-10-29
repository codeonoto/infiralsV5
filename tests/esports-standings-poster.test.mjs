import test from 'node:test';
import assert from 'node:assert/strict';
import {posterStandings} from '../src/lib/esports/standings-poster.ts';
const teams=[{id:'leader',rank:1,points:146},{id:'second',rank:2,points:139},{id:'winner',rank:3,points:132},{id:'fourth',rank:4,points:90}];
test('ongoing standings have no podium fills or winner trophy',()=>{
 const rows=posterStandings(teams,'ongoing');assert.ok(rows.every(row=>row.medalRank===undefined&&!row.trophy));assert.equal(rows[0].rank,1);
});
test('completed standings decorate exactly the top three and award one trophy',()=>{
 const rows=posterStandings(teams,'completed');assert.deepEqual(rows.map(row=>row.medalRank),[1,2,3,undefined]);assert.deepEqual(rows.filter(row=>row.trophy).map(row=>row.team.id),['leader']);
});
test('Smash eligibility is separate from winning and does not imply podium fills',()=>{
 const rows=posterStandings(teams,'ongoing',{threshold:139});assert.deepEqual(rows.filter(row=>row.qualified).map(row=>row.team.id),['leader','second']);assert.ok(rows.every(row=>!row.trophy&&row.medalRank===undefined&&!row.champion));
});
test('confirmed Smash winner ranks first with fewer points without mutating scores',()=>{
 const before=structuredClone(teams),rows=posterStandings(teams,'completed',{threshold:100,championTeamId:'winner'});
 assert.deepEqual(rows.map(row=>row.team.id),['winner','leader','second','fourth']);assert.deepEqual(rows.map(row=>row.rank),[1,2,3,4]);assert.equal(rows[0].team.points,132);assert.equal(rows[1].team.points,146);assert.equal(rows.filter(row=>row.trophy).length,1);assert.equal(rows[0].champion,true);assert.deepEqual(teams,before);
});
test('unknown champion IDs and unconfirmed thresholds never invent a Smash winner',()=>{
 const rows=posterStandings(teams,'completed',{championTeamId:'missing'});assert.equal(rows[0].team.id,'leader');assert.ok(rows.every(row=>!row.champion&&!row.trophy&&!row.qualified));
});
test('Smash cutoff marks only the last eligible row after winner ordering',()=>{
 const rows=posterStandings(teams,'completed',{threshold:139,championTeamId:'winner'});
 assert.deepEqual(rows.filter(row=>row.smashCutoff).map(row=>row.team.id),['second']);
 assert.equal(posterStandings(teams,'ongoing',{threshold:200}).some(row=>row.smashCutoff),false);
 assert.deepEqual(posterStandings(teams,'ongoing',{threshold:80}).filter(row=>row.smashCutoff).map(row=>row.team.id),['fourth']);
 assert.equal(posterStandings(teams,'ongoing').some(row=>row.smashCutoff),false);
});
