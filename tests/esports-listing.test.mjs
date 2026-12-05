import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { competitionEventHref, competitionListingCategory, competitionListingRecords, competitionPrizeLabel } from '../src/lib/esports/competition-listing.ts';
import { competitionSchedule } from '../src/lib/esports/competition-schedule.ts';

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
test('competition links preserve the stored canonical path and use the existing URL for older records', () => {
  const event = record('example', { game: 'ffmax', phase: 'ongoing' });
  const canonicalPath = '/esports/free-fire-max/ongoing/example';
  assert.equal(competitionEventHref({ ...event, canonicalPath }), canonicalPath);
  assert.equal(competitionEventHref(event), '/esports/free-fire-max/events/example');
});
test('automatic prizes use the manual currency formatter without inferring unknown or fractional amounts',()=>{
  assert.equal(competitionPrizeLabel('INR 7500000'),'₹75,00,000');assert.equal(competitionPrizeLabel(null),'To be confirmed');assert.equal(competitionPrizeLabel('₹75 lakh'),'₹75 lakh');assert.equal(competitionPrizeLabel('USD 0.50'),'USD 0.50');assert.equal(competitionPrizeLabel('INR ,,, '),'INR ,,, ');
});
test('a completed event only labels matching artwork as a winner photo', () => {
  const event = {
    id: 'pubg-2026-pubg-global-series-8-f8cd1387', game: 'pubg', status: 'completed',
    name: '2026 PUBG Global Series 8', startsOn: null, sources: [], awards: [{title: 'Champion', recipient: '17Gaming'}],
  };
  const card = competitionSchedule(event);
  assert.equal(card.bannerIsWinner, true);
  assert.match(card.bannerSrc, /pgs-8-2026-17gaming/);
  assert.equal(card.bannerCredit, 'Artwork: PUBG Esports / KRAFTON');
  assert.equal(competitionSchedule({...event, awards: [{title: 'Champion', recipient: 'Different team'}]}).bannerSrc, undefined);
  assert.equal(competitionSchedule({...event, status: 'ongoing'}).bannerIsWinner, false);
  const supplied = competitionSchedule({...event, media: {bannerSrc: card.bannerSrc}});
  assert.equal(supplied.bannerCredit, card.bannerCredit);
  assert.equal(supplied.bannerSource, card.bannerSource);
  const replacement = competitionSchedule({...event, media: {bannerSrc: '/replacement.webp'}});
  assert.equal(replacement.bannerCredit, undefined);
  assert.equal(replacement.bannerIsWinner, false);
});
test('CODM artwork uses the confirmed champion and the exact 2026 event result', () => {
  const event = {
    id: 'codm-eu-fall-open-qualifier-2-2026-81bb9e03', game: 'codm', status: 'completed',
    name: 'EU Fall Open Qualifier 2 2026', startsOn: '2026-08-01', endsOn: null, sources: [], awards: [],
  };
  const card = competitionSchedule(event);
  assert.equal(card.championArtwork.champion, 'Wanted');
  assert.equal(card.championArtwork.source, 'https://playmobile.gg/game/codm/tournaments/eu-fall-oq2');
  assert.match(card.championArtwork.logoSrc, /wt\.webp$/);
  assert.equal(card.bannerIsWinner, false);
  assert.equal(competitionSchedule({...event, startsOn: '2025-08-01'}).championArtwork, undefined);
  assert.equal(competitionSchedule({...event, status: 'ongoing'}).championArtwork, undefined);
  assert.equal(competitionSchedule({...event, awards: [{title: 'Champion', recipient: 'Different team'}]}).championArtwork, undefined);
  assert.equal(competitionSchedule({...event, awards: [{title: 'Champion', recipient: 'Wanted [WT]'}]}).championArtwork.champion, 'Wanted');
});
test('real event-list components count and render automated records without false empty states in all four games', () => {
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('./esports-listing-render.mjs', import.meta.url))], { encoding: 'utf8', windowsHide: true });
  assert.equal(child.status, 0, child.stderr);
  const {theme,podium,...results} = JSON.parse(child.stdout);
  assert.ok(theme.banner.includes('detailBanner'));assert.ok(theme.banner.includes('₹75,00,000'));
  assert.ok(theme.standings.includes('standingsGrid'));assert.equal((theme.standings.match(/class="standingsCard"/g)??[]).length,1);
  assert.ok(theme.standings.includes('<td>—</td>'));assert.ok(theme.standings.includes('<td>0</td>'));
  assert.ok(theme.series.includes('aria-label="Map scores"'));assert.ok(theme.series.includes('Fixture map'));assert.ok(theme.series.includes('13 : 11'));
  assert.ok(theme.feed.includes('Fixture Alpha vs Fixture Beta'));assert.equal(theme.feed.includes('Match start times have not been supplied'),false);
  assert.match(podium.regular, /Top three teams.*Points Leader.*Points Runner-Up.*Points Third/);
  assert.doesNotMatch(podium.regular, /Smash Team|data-smash-winner/);
  assert.match(podium.smash, /data-smash-winner="true".*Smash winner.*Smash Team.*80.*Runner-up.*Points Leader.*Third place.*Points Runner-Up/);
  assert.doesNotMatch(podium.smash, /Points Third/);
  assert.match(podium.verified, /Smash winner.*Smash Team.*Runner-up.*Points Runner-Up.*Third place.*Points Third/);
  assert.doesNotMatch(podium.verified, /Points Leader/);
  assert.doesNotMatch(podium.pending, /Top three teams|data-smash-winner/);
  for (const [game, { listing, ongoing, empty }] of Object.entries(results)) {
    assert.ok(listing.includes(`${game}-past-source`)); assert.ok(listing.includes(`${game}-future-source`)); assert.ok(listing.includes(`${game}-current-source`));
    assert.equal(listing.includes('No past events'), false); assert.equal(listing.includes('0 events'), false);
    assert.ok(ongoing.includes(`${game}-current-source`)); assert.equal(ongoing.includes('No ongoing events'), false);
    assert.equal(ongoing.includes(`${game}-future-source`), false); assert.ok(empty.includes('No past events'));
  }
});
