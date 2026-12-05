import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AutomationStore } from '../src/lib/esports/automation-store.mjs';
import { gameProfiles, verifiedCalendar, validateCompetition, allowedSource, scanSlot, nextScan } from '../src/lib/esports/automation-model.mjs';
import { DeepSeekCollector, runWorker } from '../scripts/esports/automation-worker.mjs';

function event(game = 'bgmi') {
  const source = 'https://' + gameProfiles[game].hosts[0] + '/event';
  return verifiedCalendar({ game, name: 'Test Championship 2026', startsOn: '2026-03-01', endsOn: '2026-03-03', evidence: ['Test Championship 2026 runs March 1 to March 3, 2026.'] }, source, 'Test Championship 2026 runs March 1 to March 3, 2026.', '2026-03-01T07:00:00Z');
}
function seriesEvent(game = 'valorant') {
  const d = event(game); d.coverage = 'partial'; d.status = 'completed';
  d.teams = ['a', 'b'].map(id => ({ id, name: id.toUpperCase(), roster: [] }));
  d.stages = [{ id: 'final', name: 'Final', format: 'Single elimination', rules: [] }];
  d.series = [{ id: 's1', stageId: 'final', teamIds: ['a', 'b'], startsAt: '2026-03-01T19:00:00+05:30', bestOf: 3, status: 'completed', score: [2, 0], nextSeriesId: null, maps: [], sourceUrl: d.sources[0].url }];
  return d;
}
test('all seven games have their own result family and trusted source hosts', () => {
  assert.equal(Object.keys(gameProfiles).length, 7);
  for (const game of Object.keys(gameProfiles)) assert.deepEqual(validateCompetition(event(game)), []);
  assert.equal(gameProfiles.pubg.format, 'battle-royale'); assert.equal(gameProfiles.codm.format, 'codm');
  assert.equal(gameProfiles.cs2.format, 'tactical'); assert.equal(gameProfiles.valorant.format, 'tactical');
  assert.equal(allowedSource('https://krafton.in.evil.example/event', 'bgmi'), false);
  assert.equal(allowedSource('https://user:password@krafton.in/event', 'bgmi'), false);
  assert.equal(allowedSource('https://krafton.in:444/event', 'bgmi'), false);
  assert.equal(allowedSource('https://krafton.in/event', 'codm'), false);
  assert.equal(allowedSource('https://www.16score.com/bgmi-series/example/teams/team/players/player?tab=matches', 'bgmi'), true);
  assert.equal(allowedSource('https://www.16score.com/bgmi-series/example/teams/team/players/player?tab=matches', 'pubgm'), false);
  assert.equal(allowedSource('https://www.16score.com/redirect?tab=matches', 'bgmi'), false);
  assert.equal(allowedSource('https://technosports.co.in/example-match-report/', 'bgmi'), true);
  assert.equal(allowedSource('https://technosports.co.in/example-match-report/?redirect=elsewhere', 'bgmi'), false);
});
test('a migrated event can preserve an exact historical source without accepting source changes', () => {
  const draft = event('pubgm');
  const historical = { ...draft.sources[0], url: 'https://example.invalid/archived-standings' };
  draft.sources = [historical];
  draft.evidence = draft.evidence.map(entry => ({ ...entry, sourceUrl: historical.url }));
  assert.match(validateCompetition(draft).join(' '), /registered source URLs/);
  assert.deepEqual(validateCompetition(draft, { historicalSources: [historical] }), []);
  draft.sources = [{ ...historical, label: 'Changed attribution' }];
  assert.match(validateCompetition(draft, { historicalSources: [historical] }).join(' '), /registered source URLs/);
});
test('calendar evidence cannot manufacture dates, event identities, live status or results', () => {
  const base = { game: 'bgmi', name: 'Test Championship 2026', startsOn: '2026-03-01', endsOn: null, evidence: ['Test Championship 2026 starts March 1, 2026.'] }, url = 'https://krafton.in/event';
  assert.throws(() => verifiedCalendar(base, url, 'Unrelated source'), /candidate/);
  assert.throws(() => verifiedCalendar({ ...base, startsOn: '2026-03-09' }, url, base.evidence[0]), /dates/);
  assert.throws(() => verifiedCalendar({ ...base, evidence: ['Test Championship 2026 starts March 1, 2026. Extra invented words.'] }, url, base.evidence[0]), /excerpts/);
  assert.throws(() => verifiedCalendar({ ...base, evidence: ['Another event starts March 1, 2026.'] }, url, base.evidence[0] + ' Another event starts March 1, 2026.'), /identify/);
  assert.equal(event().status, 'unverified'); assert.equal(event().coverage, 'calendar');
  assert.equal(event().brMatches.length, 0);
  assert.throws(() => verifiedCalendar({ ...base, startsOn: '2026-02-30' }, url, base.evidence[0]), /candidate/);
});
test('tactical series are separate from BR placements and reject impossible winners', () => {
  const d = seriesEvent(); assert.deepEqual(validateCompetition(d), []);
  d.series[0].score = [2, 2]; assert.match(validateCompetition(d).join(' '), /winning score/);
  d.series[0].score = [2, 0]; d.series[0].startsAt = '2026-03-01T19:00:00'; assert.match(validateCompetition(d).join(' '), /timezone/);
  d.series[0].startsAt = null; d.series[0].nextSeriesId = 's1'; assert.match(validateCompetition(d).join(' '), /progression/);
  const br = event(); br.series = seriesEvent().series; assert.match(validateCompetition(br).join(' '), /game format/);
});
test('COD Mobile records mode scores while map winners must match series totals', () => {
  const d = seriesEvent('codm'); const sourceUrl = d.sources[0].url;
  d.series[0].maps = [{ id: 'hp', name: 'Map 1', mode: 'Hardpoint', score: [250, 190], winnerId: 'a', sourceUrl }, { id: 'sd', name: 'Map 2', mode: 'Search and Destroy', score: [6, 3], winnerId: 'a', sourceUrl }];
  assert.deepEqual(validateCompetition(d), []);
  d.series[0].maps[0].mode = 'Battle Royale'; assert.match(validateCompetition(d).join(' '), /mode/);
  d.series[0].maps[0].mode = 'Hardpoint'; d.series[0].maps[0].winnerId = 'b'; assert.match(validateCompetition(d).join(' '), /winner|Map wins/);
});
test('BR scorecards need every distinct placement; cumulative totals are independent', () => {
  const d = event('pubg'); d.coverage = 'partial'; d.status = 'completed';
  d.teams = ['a', 'b'].map(id => ({ id, name: id, roster: [] })); d.stages = [{ id: 'final', name: 'Final', format: 'BR', rules: [] }];
  const sourceUrl = d.sources[0].url;
  d.brMatches = [{ id: 'm1', stageId: 'final', map: 'Erangel', startsAt: null, sourceUrl, results: [{ teamId: 'a', placement: 1, eliminations: 3, points: null }, { teamId: 'b', placement: 2, eliminations: 5, points: null }] }];
  assert.deepEqual(validateCompetition(d), []);
  d.brMatches[0].results[1].placement = 1; assert.match(validateCompetition(d).join(' '), /finishing placement/);
  d.brMatches = []; d.standings = [{ stageId: 'final', throughMatch: 6, sourceUrl, rows: [{ teamId: 'a', rank: 1, played: 6, points: 70, wins: null, eliminations: null }] }];
  assert.deepEqual(validateCompetition(d), []); assert.equal(d.brMatches.length, 0);
});
test('coverage completeness requires data and never follows from a successful calendar scan', () => {
  const d = event(); d.coverage = 'complete'; d.missing = []; assert.match(validateCompetition(d).join(' '), /participants/);
});
test('IST schedules handle midnight, UTC rollover and exact slots', () => {
  const slots = ['07:00', '17:00', '23:00'];
  assert.equal(scanSlot('2026-01-01T19:00:00Z', slots), '2026-01-01T23:00:00+05:30');
  assert.equal(nextScan('2026-01-01T19:00:00Z', slots), '2026-01-02T07:00:00+05:30');
  assert.equal(scanSlot('2026-01-02T01:30:00Z', slots), '2026-01-02T07:00:00+05:30');
});
test('all 84 game/month scopes persist and concurrent workers cannot claim the same job', () => {
  const dir = mkdtempSync(join(tmpdir(), 'infirals-automation-')), path = join(dir, 'state.sqlite');
  const a = new AutomationStore(path), b = new AutomationStore(path);
  try {
    a.seed(); a.seed(); assert.equal(a.snapshot().jobs.length, 84);
    const one = a.claim(), two = b.claim(); assert.notEqual(one.game + one.period, two.game + two.period);
    a.finish(one, 2); assert.equal(a.snapshot().jobs.find(j => j.game === one.game && j.period === one.period).state, 'scanned');
    assert.throws(() => b.finish(one, 1), /lease/);
    const stale = { ...two, lease: 'wrong' }; assert.throws(() => b.write(event(two.game), { actor: 'worker', revision: 0, automated: true, job: stale }), /lease/);
  } finally { a.close(); b.close(); rmSync(dir, { recursive: true, force: true }); }
});
test('draft publication, revisions, locks and detailed manual edits survive automation', () => {
  const store = new AutomationStore(':memory:');
  try {
    const d = event(); const first = store.write(d, { actor: 'worker', revision: 0, automated: true }); assert.equal(store.published().length, 0);
    const published = store.write(d, { actor: 'editor', revision: first.revision, publish: true }); assert.equal(store.published().length, 1);
    assert.throws(() => store.write(d, { actor: 'editor', revision: 0 }), /CONFLICT/);
    const locked = store.lock(d.id, published.revision, true, 'editor');
    const changed = structuredClone(d); changed.prizePool = 'USD 100';
    store.write(changed, { actor: 'worker', revision: locked.revision, automated: true }); assert.equal(store.record(d.id).draft.prizePool, null);
    const detail = seriesEvent(); const saved = store.write(detail, { actor: 'editor', revision: 0 });
    store.write(event('valorant'), { actor: 'worker', revision: saved.revision, automated: true }); assert.equal(store.record(detail.id).draft.series.length, 1);
  } finally { store.close(); }
});
test('daily limits reserve before requests, survive multiple connections and reset at UTC midnight', () => {
  const store = new AutomationStore(':memory:');
  try {
    store.configure({ ...store.config(), maxSearch: 1, maxUSD: .01 }, 'editor');
    const id = store.reserve('search', 'bgmi', .00075, '2026-03-01T23:59:00Z');
    assert.throws(() => store.reserve('search', 'bgmi', .00075, '2026-03-01T23:59:01Z'), /budget/);
    store.settle(id, 0, 0, 0, 'rejected'); assert.throws(() => store.reserve('search', 'bgmi', .00075, '2026-03-01T23:59:02Z'), /budget/);
    assert.ok(store.reserve('search', 'bgmi', .00075, '2026-03-02T00:00:00Z'));
    assert.throws(() => store.reserve('model', 'bgmi', .02, '2026-03-02T00:00:00Z'), /budget/);
  } finally { store.close(); }
});
test('public snapshots never include private revisions or operational metadata', () => {
  const store = new AutomationStore(':memory:');
  try {
    const d = event(); const published = store.write(d, { actor: 'editor', revision: 0, publish: true });
    const draft = structuredClone(d); draft.name = 'Private correction'; draft.sources[0].checkedAt = '2026-11-13T07:00:00Z';
    store.write(draft, { actor: 'editor', revision: published.revision });
    const publicRecord = store.published()[0];
    assert.equal(publicRecord.published.name, d.name); assert.equal(publicRecord.checkedAt, d.sources[0].checkedAt);
    assert.equal('draft' in publicRecord, false); assert.equal('reason' in publicRecord, false); assert.equal('revision' in publicRecord, false);
    const before = store.record(d.id); const unpublished = store.unpublish(d.id, before.revision, 'editor'); assert.equal(store.published().length, 0); assert.equal(unpublished.draft.name, 'Private correction'); assert.equal(unpublished.revision, before.revision + 1);
    store.seed(); const snapshot = store.snapshot(); assert.equal(Object.getPrototypeOf(snapshot.jobs[0]), Object.prototype);
  } finally { store.close(); }
});

test('provider failures retain uncertain reservations and paused workers do not spend', async () => {
  const store = new AutomationStore(':memory:'); let calls = 0;
  try {
    const collector = new DeepSeekCollector(store, 'test-key', async () => { calls++; throw Error('timeout'); });
    const result = await runWorker(store, collector); assert.equal(result.state, 'paused'); assert.equal(calls, 0);
    await assert.rejects(collector.call('search', 'bgmi', { query: 'test' }), /timeout/);
    assert.equal(store.snapshot().usage[0].estimatedUSD, .00075);
  } finally { store.close(); }
});
test('collector ignores off-domain search results and creates only private source-backed calendar drafts', async () => {
  const store = new AutomationStore(':memory:'); let calls = 0;
  try {
    store.seed(2026, ['bgmi']); store.db.prepare("DELETE FROM jobs WHERE period!='2026-03'").run(); const job = store.claim();
    const answers = [{ results: [{ url: 'https://evil.example/' }, { url: 'https://krafton.in/event' }] }, { content: 'Test Championship 2026 runs March 1 to March 3, 2026.' }, { usage: { prompt_tokens: 100, completion_tokens: 100 }, choices: [{ message: { content: JSON.stringify({ events: [{ game: 'bgmi', name: 'Test Championship 2026', startsOn: '2026-03-01', endsOn: '2026-03-03', evidence: ['Test Championship 2026 runs March 1 to March 3, 2026.'] }] }) } }] }];
    const collector = new DeepSeekCollector(store, 'test-key', async () => new Response(JSON.stringify(answers[calls++]), { status: 200 }));
    assert.equal(await collector.discover(job), 1); assert.equal(calls, 3);
    const records = store.snapshot().records; assert.equal(records.length, 1); assert.equal(records[0].published, null); assert.equal(records[0].draft.status, 'unverified');
  } finally { store.close(); }
});
