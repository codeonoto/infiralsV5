import test from 'node:test';
import assert from 'node:assert/strict';
import { parseExpressionAt } from 'acorn';
import { encode } from 'turbo-stream';
import { literalData, flightData, remixData } from '../src/lib/esports/source-data.mjs';
import { emptyCompetition, validateCompetition } from '../src/lib/esports/automation-model.mjs';
import { pubgResults, riotResults, blastResults, codmResults, garenaResults, esportsamazeResults, riotInventory } from '../src/lib/esports/source-adapters.mjs';
import { AutomationStore } from '../src/lib/esports/automation-store.mjs';
import { processSource, resultCorrection, runSources } from '../scripts/esports/source-worker.mjs';
import { evidenceDetails } from '../scripts/esports/automation-worker.mjs';
import { syncLegacy } from '../src/lib/esports/automation-legacy.mjs';

const now = '2026-11-13T12:00:00.000Z';
const later = '2026-11-13T12:11:00.000Z';
const flight = value => `<script>self.__next_f.push(${JSON.stringify([1, '0:' + JSON.stringify(value) + '\n'])})</script>`;
const nuxt = value => `<script>window.__NUXT__=${JSON.stringify({ fetch: { source: value } })}</script>`;
const roots = { pubg: 'https://pubgesports.com/en/tournament/183', valorant: 'https://valorantesports.com/en-US/results/1/stage/2', cs2: 'https://blast.tv/cs/tournaments/test-2026', codm: 'https://playmobile.gg/game/codm/tournaments/test-2026', ffmax: 'https://esports.ff.garena.co.id/pertandingan', bgmi: 'https://esportsamaze.com/bgmi/tournaments/test-2026/standings' };
function doc(game) { const d = emptyCompetition(game, 'Test Championship 2026', '2026-03-01'); d.sources = [{ url: roots[game], label: 'Source', checkedAt: now }]; d.evidence = [{ field: 'Dates', quote: 'March 1, 2026', sourceUrl: roots[game] }]; return d; }
async function remix(value) { const text = await new Response(encode(value)).text(); return `<script>window.__reactRouterContext.streamController.enqueue(${JSON.stringify(text)})</script>`; }
const request = html => async () => new Response(html, { headers: { 'Content-Type': 'text/html' } });

test('source data is deserialized without executing page code or unsafe properties', async () => {
  const parse = v => parseExpressionAt(v, 0, { ecmaVersion: 2020 });
  assert.deepEqual(literalData(parse('(function(a){return {name:a}})("safe")')), { name: 'safe' });
  assert.throws(() => literalData(parse('(()=>{globalThis.compromised=true})()')), /Executable/);
  assert.throws(() => literalData(parse('({__proto__:{polluted:true}})')), /Unsafe/);
  assert.deepEqual(flightData(flight({ event: 'safe' })), [{ event: 'safe' }]);
  const data = await remixData(await remix({ loaderData: { date: new Date(now), rows: [1, 2] } }));
  assert.equal(data.loaderData.date.toISOString(), now);
});
test('PUBG points-table rank never becomes a survival placement', () => {
  const root = { currentTournament: { tournamentId: 183 }, activeMatchBigId: 1, matchBigFilterList: [{ value: 1, label: 'Final' }], rankingState: { rankingList: [{ teamId: 1, teamDisplayTitle: 'A', rank: 1, place: 6, kill: 11, total: 17, wwcd: 0 }, { teamId: 2, teamDisplayTitle: 'B', rank: 2, place: 10, kill: 6, total: 16, wwcd: 1 }] }, matchState: { matchList: [{ matchList: [{ matchId: 10, mapType: 'Erangel', matchResultList: [{ teamId: 1, teamDisplayTitle: 'A', rank: 1, place: 6, kill: 11, total: 17 }, { teamId: 2, teamDisplayTitle: 'B', rank: 2, place: 10, kill: 6, total: 16 }] }] }] } };
  const d = pubgResults(nuxt(root), doc('pubg'), roots.pubg, { tournamentId: 183 }, now);
  assert.equal(d.brMatches.length, 0); assert.equal(d.matchStandings[0].rows[0].scoreboardRank, 1); assert.equal(d.standings[0].throughMatch, null); assert.equal(d.standings[0].rows[0].played, null);
  root.rankingState.rankingList[0].total = 100; assert.throws(() => pubgResults(nuxt(root), doc('pubg'), roots.pubg, { tournamentId: 183 }, now), /arithmetic/);
});
test('Riot tournament IDs distinguish identical league edition labels', () => {
  const tournament = id => ({ id, name: '2026', startTime: '2026-01-01', endTime: '2026-02-01', stages: [] });
  const events = riotInventory(flight({ __typename: 'League', name: 'Test league', tournaments: [tournament('1'), tournament('2')] }), roots.valorant, now);
  assert.equal(events.length, 2); assert.notEqual(events[0].document.id, events[1].document.id);
});
test('Riot results hold unknown formats and validate confirmed winners', () => {
  const match = { __typename: 'Match', id: 'match-1', structuralId: 'm1', state: 'completed', startTime: now, matchTeams: [{ teamId: 'a', name: 'A', result: { gameWins: 2, outcome: 'win' } }, { teamId: 'b', name: 'B', result: { gameWins: 0, outcome: 'loss' } }] };
  const html = flight([{ __typename: 'Cell', name: 'Final', slug: 'final', matches: [match] }]);
  const context = { tournamentId: '1', stageId: '2' };
  assert.equal(riotResults(html, doc('valorant'), roots.valorant, context, now).series[0].status, 'reported');
  assert.equal(riotResults(html, doc('valorant'), roots.valorant, { ...context, bestOfByCell: { Final: 3 } }, now).series[0].status, 'completed');
  match.matchTeams[0].result.outcome = 'loss'; assert.throws(() => riotResults(flight([{ __typename: 'Cell', name: 'Final', matches: [match] }]), doc('valorant'), roots.valorant, context, now), /winner/);
});
test('BLAST confirms a series from ended map scorecards and holds incomplete evidence', async () => {
  const match = { id: 'm', type: 'BO3', teamA: { id: 'a', name: 'A' }, teamB: { id: 'b', name: 'B' }, teamAScore: 2, teamBScore: 0, scheduledAt: new Date('2026-03-01T12:00:00Z'), maps: [1, 2].map(id => ({ id, name: 'Dust II', endedAt: new Date('2026-03-01T14:00:00Z'), teamAScore: 13, teamBScore: 6 })) };
  const root = { loaderData: { tournament: { tournament: { id: 'test-2026' }, tournamentMatchesPromise: [match] } } };
  const done = await blastResults(await remix(root), doc('cs2'), roots.cs2, { tournamentId: 'test-2026' }, now);
  assert.equal(done.series[0].status, 'completed'); assert.equal(done.series[0].maps.length, 2);
  match.maps[0].teamBScore = 13;
  const held = await blastResults(await remix(root), doc('cs2'), roots.cs2, { tournamentId: 'test-2026' }, now);
  assert.equal(held.series[0].status, 'reported');
});
test('CODM retains walkovers as reported decisions and does not invent map modes', () => {
  const m = { id: 'one', team1: { name: 'A', tag: 'A' }, team2: { name: 'B', tag: 'B' }, status: 'COMPLETED', team1Score: 1, team2Score: 0, winnerSide: 'team1', bestOf: 5, scheduledAt: now };
  const html = flight({ gameSlug: 'codm', slug: 'test-2026', eventStatus: 'COMPLETED', initialMatches: [m, m] });
  const d = codmResults(html, doc('codm'), roots.codm, { slug: 'test-2026' }, now);
  assert.equal(d.series.length, 1); assert.equal(d.series[0].status, 'reported'); assert.deepEqual(d.series[0].maps, []);
});
test('Garena uses the explicit WIB timezone and retains image-only evidence', () => {
  const html = flight({ matches: [{ title: 'FFWS Global Finals 2026 · Day 1', datetimeIso: '2026-11-13T19:00:00', watchHref: 'https://youtube.com/watch?v=test', resultImage: 'https://example.com/result.png' }] });
  const d = garenaResults(html, doc('ffmax'), roots.ffmax, {}, now);
  assert.equal(d.fixtures[0].startsAt, '2026-11-13T12:00:00.000Z'); assert.equal(d.brMatches.length, 0); assert.equal(d.fixtures[0].resultImageUrl, 'https://example.com/result.png');
});
test('BGMI accepts published finishing placements and rejects incomplete lobbies', () => {
  const root = { tournamentSlug: 'test-2026', teams: { a: { name: 'A', gameSlug: 'bgmi' }, b: { name: 'B', gameSlug: null } }, stages: [{ stageName: 'Final' }], matches: [{ id: 'm', stageName: 'Final', mapName: 'Erangel', scheduledAt: now, status: 'COMPLETED', results: [{ teamId: 'a', rank: 1, wwcd: true, placePoints: 10, elimsPoints: 3, totalPoints: 13 }, { teamId: 'b', rank: 2, wwcd: false, placePoints: 6, elimsPoints: 2, totalPoints: 8 }] }] };
  const d = esportsamazeResults(flight(root), doc('bgmi'), roots.bgmi, { slug: 'test-2026' }, now); assert.equal(d.brMatches[0].results[0].placement, 1);
  root.teams.b.gameSlug='pubgm';assert.equal(esportsamazeResults(flight(root),doc('bgmi'),roots.bgmi,{slug:'test-2026'},now).brMatches.length,1);
  root.teams.b.gameSlug='valorant';assert.throws(()=>esportsamazeResults(flight(root),doc('bgmi'),roots.bgmi,{slug:'test-2026'},now),/another game/);root.teams.b.gameSlug='bgmi';
  root.matches[0].results[1].rank = 3; assert.throws(() => esportsamazeResults(flight(root), doc('bgmi'), roots.bgmi, { slug: 'test-2026' }, now), /finishing/);
});
test('AI details require exact evidence and never produce numeric results', () => {
  const d = doc('bgmi'), page = 'Test Championship 2026 is organized by Test Organizer.';
  const result = evidenceDetails(d, { eventName: d.name, details: [{ kind: 'organizer', value: 'Test Organizer', quote: page }, { kind: 'team', value: 'Invented Team', quote: page }, { kind: 'score', value: '2-0', quote: page }] }, roots.bgmi, page, now);
  assert.equal(result.organizer, 'Test Organizer'); assert.equal(result.teams.length, 0); assert.equal(result.brMatches.length, 0);
  assert.throws(() => evidenceDetails(d, { eventName: 'Other', details: [] }, roots.bgmi, page, now), /event/);
});
test('BGMI reconciles sponsored team aliases and preserves existing match/stat IDs', () => {
  const d = doc('bgmi'); d.legacyId = 'legacy-test'; d.coverage = 'partial';
  d.teams = [{id:'original-a',name:'Team A',roster:[]},{id:'original-b',name:'Team B',roster:[]}];
  d.stages = [{id:'final',name:'Final',format:'Battle royale',rules:[]}];
  d.brMatches = [{id:'legacy-match-1',stageId:'final',startsAt:now,map:'Erangel',sourceUrl:roots.bgmi,results:[{teamId:'original-a',placement:1,eliminations:3,points:13},{teamId:'original-b',placement:2,eliminations:2,points:8}]}, {id:'esam-match-source-1',stageId:'final',startsAt:now,map:'Erangel',sourceUrl:roots.bgmi,results:[{teamId:'original-a',placement:1,eliminations:3,points:13},{teamId:'original-b',placement:2,eliminations:2,points:8}]}];
  const root = {tournamentSlug:'test-2026',teams:{a:{name:'Team A',displayName:'Sponsor Team A',gameSlug:'bgmi'},b:{name:'Team B',gameSlug:'bgmi'}},stages:[{stageName:'Final'}],matches:[{id:'source-1',stageName:'Final',status:'COMPLETED',mapName:'Erangel',scheduledAt:now,results:[{teamId:'a',rank:1,wwcd:true,placePoints:10,elimsPoints:3,totalPoints:13},{teamId:'b',rank:2,wwcd:false,placePoints:6,elimsPoints:2,totalPoints:8}]}]};
  const first = esportsamazeResults(flight(root),d,roots.bgmi,{slug:'test-2026'},now);
  assert.equal(first.brMatches.length,1);assert.equal(first.brMatches[0].id,'legacy-match-1');assert.equal(first.teams.length,2);assert.equal(first.brMatches[0].sourceIds[roots.bgmi],'source-1');
  root.stages[0].stageName='Grand Finals';root.matches[0].stageName='Grand Finals';const alias=esportsamazeResults(flight(root),first,roots.bgmi,{slug:'test-2026'},now);assert.equal(alias.stages.length,1);assert.equal(alias.brMatches.length,1);assert.equal(alias.brMatches[0].id,'legacy-match-1');root.stages[0].stageName='Final';root.matches[0].stageName='Final';
  root.matches[0].results[0].elimsPoints=4;root.matches[0].results[0].totalPoints=14;
  const correction=esportsamazeResults(flight(root),first,roots.bgmi,{slug:'test-2026'},later);
  assert.equal(correction.brMatches[0].id,'legacy-match-1');assert.equal(resultCorrection(first,correction),true);
  const unrelated=structuredClone(d);unrelated.brMatches[0].results[0].eliminations=50;
  assert.throws(()=>esportsamazeResults(flight(root),unrelated,roots.bgmi,{slug:'test-2026'},now),/identity/);
});
test('source leases, stable observations, corrections and editor protection gate publication', async () => {
  const s = new AutomationStore(':memory:');
  try {
    const d = doc('ffmax'); s.write(d, { actor: 'worker', revision: 0, automated: true });
    s.configure({ ...s.config(), autoPublishResults: true }, 'owner');
    const id = s.registerSource({ game: 'ffmax', eventId: d.id, url: roots.ffmax, adapter: 'garena', pollMinutes: 5, autoPublish: true }, now);
    const html = flight({ matches: [{ title: 'FFWS Global Finals 2026', datetimeIso: '2026-11-13T19:00:00', watchHref: 'https://youtube.com/watch?v=test' }] });
    const first = s.claimSource(now); assert.equal(first.id, id);
    await processSource(s, first, { request: request(html), now }); assert.equal(s.record(d.id).published, null); s.finishSource(first, { now });
    const second = s.claimSource(later); const r = await processSource(s, second, { request: request(html), now: later }); assert.equal(r.state, 'published'); s.finishSource(second, { now: later });
    const record = s.record(d.id); assert.equal(record.published.fixtures.length, 1);
    s.write({ ...record.draft, venue: 'Editor correction' }, { actor: 'editor', revision: record.revision });
    const third = s.claimSource('2026-11-13T12:22:00.000Z');
    await processSource(s, third, { request: request(html), now: '2026-11-13T12:22:00.000Z' }); assert.equal(s.record(d.id).draft.venue, 'Editor correction'); assert.equal(s.proposals(d.id).length, 1);
    assert.throws(() => s.write(d, { actor: 'worker', revision: s.record(d.id).revision, automated: true, sourceLease: { ...third, lease: 'stale' } }), /lease/);
  } finally { s.close(); }
});
test('blocked hosts cool down while another game continues; paused workers never fetch', async () => {
  const s = new AutomationStore(':memory:');
  try {
    for (const game of ['pubg','ffmax']) { const d = doc(game); s.write(d,{actor:'worker',revision:0,automated:true}); s.registerSource({game,eventId:d.id,url:roots[game],adapter:game==='pubg'?'pubg':'garena'},now); }
    const job = s.claimSource(now); s.finishSource(job,{error:'Source returned HTTP 403.',state:'held',now});
    s.requestCheck(job.id,later); const other=s.claimSource(later); assert.notEqual(other.game,job.game);
    let calls=0; const r=await runSources(s,{request:async()=>{calls++;}});assert.equal(r.state,'paused');assert.equal(calls,0);
  } finally {s.close();}
});
test('summaries omit score payloads; history restores drafts; duplicates retain their history', () => {
  const s = new AutomationStore(':memory:');
  try {
    const d=doc('bgmi'), original=s.write(d,{actor:'worker',revision:0,automated:true});
    const edit=s.write({...d,venue:'New venue'},{actor:'editor',revision:original.revision});
    const restored=s.restore(d.id,s.history(d.id).at(-1).id,edit.revision,'editor');assert.equal(restored.draft.venue,null);
    const duplicate={...d,id:d.id+'-duplicate'};const copy=s.write(duplicate,{actor:'worker',revision:0,automated:true});s.linkDuplicate(copy.id,d.id,copy.revision,'editor');
    assert.equal(s.snapshot(undefined,now,true).records.length,1);assert.equal(s.record(copy.id).locked,true);assert.equal(s.history(copy.id)[0].action,'link-duplicate');assert.equal(s.record(copy.id).draft.supersededBy,d.id);
    assert.equal(s.publishedRecord(d.id,'bgmi'),null);
    assert.ok(validateCompetition({...d,statistics:{bad:true}}).length);
  } finally {s.close();}
});
test('original Studio changes and deletions cannot silently overwrite or resurrect public automation', () => {
  const s=new AutomationStore(':memory:');
  try {
    const event={id:'original-2026',game:'bgmi',name:'Original 2026',startsOn:'2026-03-01',endsOn:'2026-03-03',scheduled:{game:'bgmi',status:'Upcoming'}};
    const snapshot={catalog:[event],published:[],deleted:[]};assert.equal(syncLegacy(s,snapshot,now).imported,1);
    const first=s.record(event.id);s.write(first.draft,{actor:'editor',revision:first.revision,publish:true});
    event.prizePool='USD 10';assert.equal(syncLegacy(s,snapshot,later).held,1);assert.equal(s.record(event.id).locked,true);assert.equal(s.record(event.id).published.prizePool,null);
    snapshot.deleted=[event.id];syncLegacy(s,snapshot,later);assert.equal(s.record(event.id).published,null);
  } finally {s.close();}
});
test('published scoreboard corrections need review even when no BR placements exist', () => {
  const d=doc('pubg');d.matchStandings=[{id:'m',rows:[{points:10}]}];const changed=structuredClone(d);changed.matchStandings[0].rows[0].points=11;assert.equal(resultCorrection(d,changed),true);
});
