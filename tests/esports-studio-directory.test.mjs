import assert from 'node:assert/strict';
import test from 'node:test';
import {studioEventDirectory,studioEventOverview} from '../src/lib/esports/studio-events-directory.ts';

function catalog(id, game = 'bgmi') {
  return {event: {id, game, name: 'Catalog event', bannerSrc: '/catalog.webp'}, status: 'completed'};
}

function competition(id, overrides = {}) {
  return {id, game: 'bgmi', name: 'Competition entry', status: 'completed', published: true, ...overrides};
}

test('dashboard counts one entry per event and orders activity by the shared revision time', () => {
  const checkedAt = '2026-11-12T00:00:00.000Z';
  const createdAt = new Date('2026-11-10T00:00:00.000Z');
  const updatedAt = new Date('2026-12-03T00:00:00.000Z');
  const {entries} = studioEventDirectory([catalog('archived'), catalog('duplicate')], [], [
    competition('duplicate', {published:false, checkedAt, createdAt, updatedAt}),
    competition('ongoing', {status:'ongoing', checkedAt}),
  ]);
  const overview = studioEventOverview(entries);
  assert.deepEqual(overview.counts, {total:3, upcoming:0, ongoing:1, completed:2, published:2});
  assert.deepEqual(overview.recent.map(row => row.id), ['duplicate', 'ongoing']);
  assert.equal(overview.recent[0].updatedAt, updatedAt.toISOString());
  assert.deepEqual(overview.created, [createdAt.toISOString()]);
});

test('the editable competition owns an overlapping entry after it is unpublished', () => {
  const result = studioEventDirectory([catalog('event')], [], [competition('event', {published: false})]);
  assert.equal(result.entries.length, 1);
  assert.equal(result.find('event').competition, true);
  assert.equal(result.find('event').version, 'Draft');
  assert.equal(result.find('event').image.src, '/catalog.webp');
});

test('a unique same-game legacy ID opens the competition, while an ambiguous ID remains available', () => {
  const seed = catalog('legacy');
  const imported = competition('current', {legacyId: 'legacy'});
  const result = studioEventDirectory([seed], [], [imported]);
  assert.deepEqual(result.entries.map(event => event.id), ['current']);
  assert.equal(result.find('legacy'), result.find('current'));

  const withAnotherClaim = studioEventDirectory([seed], [], [imported, competition('other', {legacyId: 'legacy'})]);
  assert.equal(withAnotherClaim.find('legacy').competition, undefined);
  assert.equal(withAnotherClaim.entries.length, 3);
});

test('a registered alias retains one editable card even when its canonical ID is only in the catalog', () => {
  const legacy = 'ffmax-free-fire-max-india-cup-2026-fall-cf60b63c';
  const canonical = 'ffmic-2026-fall';
  const result = studioEventDirectory([catalog(canonical, 'ffmax')], [], [competition(legacy, {game: 'ffmax'})]);
  assert.equal(result.entries.length, 1);
  assert.equal(result.find(canonical).competition, true);
  assert.equal(result.find(canonical), result.find(legacy));
});
