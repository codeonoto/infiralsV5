import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { competitionListingCategory, competitionListingRecords, competitionPrizeLabel } from '../src/lib/esports/competition-listing.ts';

function record(id, { game = 'codm', phase = 'upcoming', start = '2026-01-01', end = null, state, supersededBy } = {}) {
  return { id, game, checkedAt: '2026-11-13T17:00:00Z', published: { id, game, startsOn: start, endsOn: end, status: 'unverified', lifecycle: { phase, sourceState: state }, supersededBy } };
}
test('historical unknown-duration events remain listed without claiming completion; explicit postponements remain upcoming', () => {
  assert.equal(competitionListingCategory(record('historical')), 'past');
  assert.equal(competitionListingCategory(record('future', { start: '2026-12-01' })), 'upcoming');
  assert.equal(competitionListingCategory(record('postponed', { state: 'upcoming' })), 'upcoming');
  assert.equal(competitionListingCategory(record('ongoing', { phase: 'ongoing' })), 'ongoing');
});
test('listing counts exclude cross-game records, duplicates, superseded records and the wrong event period', () => {
  const records = [record('past'), record('past'), record('legacy'), record('other', { game: 'cs2' }), record('replaced', { supersededBy: 'past' }), record('future', { start: '2026-12-01' })];
  assert.deepEqual(competitionListingRecords(records, 'codm', 'past', ['legacy']).map(r => r.id), ['past']);
});
test('automatic prizes use the manual currency formatter without inferring unknown or fractional amounts',()=>{
  assert.equal(competitionPrizeLabel('INR 7500000'),'₹75,00,000');assert.equal(competitionPrizeLabel(null),'To be confirmed');assert.equal(competitionPrizeLabel('₹75 lakh'),'₹75 lakh');assert.equal(competitionPrizeLabel('USD 0.50'),'USD 0.50');assert.equal(competitionPrizeLabel('INR ,,, '),'INR ,,, ');
});
test('real event-list components count and render automated records without false empty states in all four games', () => {
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('./esports-listing-render.mjs', import.meta.url))], { encoding: 'utf8', windowsHide: true });
  assert.equal(child.status, 0, child.stderr);
  const {theme,...results} = JSON.parse(child.stdout);
  assert.ok(theme.banner.includes('detailBanner'));assert.ok(theme.banner.includes('₹75,00,000'));
  assert.ok(theme.standings.includes('standingsGrid'));assert.equal((theme.standings.match(/class="standingsCard"/g)??[]).length,2);
  assert.ok(theme.standings.includes('<td>—</td>'));assert.ok(theme.standings.includes('<td>0</td>'));
  assert.ok(theme.series.includes('seriesScore'));assert.ok(theme.series.includes('Fixture map'));assert.ok(theme.series.includes('13 : 11'));
  assert.ok(theme.feed.includes('Fixture Alpha vs Fixture Beta'));assert.equal(theme.feed.includes('Match start times have not been supplied'),false);
  for (const [game, { listing, ongoing, empty }] of Object.entries(results)) {
    assert.ok(listing.includes(`${game}-past-source`)); assert.ok(listing.includes(`${game}-future-source`)); assert.ok(listing.includes(`${game}-current-source`));
    assert.equal(listing.includes('No past events'), false); assert.equal(listing.includes('0 events'), false);
    assert.ok(ongoing.includes(`${game}-current-source`)); assert.equal(ongoing.includes('No ongoing events'), false);
    assert.equal(ongoing.includes(`${game}-future-source`), false); assert.ok(empty.includes('No past events are listed'));
  }
});
