import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { editorialLoader } from '../scripts/content-c3-review.mjs';
const load = editorialLoader();
const { draftContentRecords: allRecords } = load('@/content/editorial/records');
const records = allRecords.filter(r => r.kind === 'guide');
const { createPublicRegistry, contentFingerprint } = load('@/lib/content/policy');

test('six substantial C3 drafts retain path reservations and no publication authority', () => {
  assert.deepEqual(records.map(r => r.id).sort(), ['G-CR-01', 'G-CR-02', 'G-ES-01', 'G-ES-02', 'G-MC-01', 'G-MC-02']);
  for (const topic of ['minecraft', 'creator', 'esports']) assert.equal(records.filter(r => r.topic === topic).length, 2);
  for (const r of records) {
    assert.equal(r.revision, 2); assert.equal(r.state, 'draft');
    assert.equal(r.approval, null); assert.equal(r.release, null); assert.equal(r.publishedAt, null);
    assert.equal(r.reviewedAt, null); assert.equal(r.approvedAt, null);
    assert.deepEqual(r.contributors, []); assert.equal(r.checks.attributionComplete, false);
    assert.equal(r.checks.assistanceDisclosureApproved, false);
    assert.ok(r.body.filter(b => b.type === 'step').length >= 7);
    const prose = JSON.stringify(r.body); assert.ok(prose.split(/\s+/).length > 450);
    assert.ok(r.guide.prerequisites.length >= 3); assert.ok(r.evidence.disclosure);
    assert.equal(r.evidence.testedVersions.length, 0); assert.equal(r.evidence.status, 'owner-evidence-needed');
    assert.ok(r.sources.length >= 2);
    for (const s of r.sources) {
      assert.ok(s.primary); assert.ok(s.supports.length); assert.ok(Date.parse(s.accessedAt) <= Date.now());
      for (const anchor of s.supports) assert.ok(r.body.some(b => b.id === anchor), `${r.id}: ${anchor}`);
    }
    assert.ok(r.relatedIds.every(id => records.some(other => other.id === id && id !== r.id)));
  }
});
test('real body, titles and source notes are absent from every public inventory', () => {
  const registry = createPublicRegistry(records);
  assert.deepEqual(registry.navigation, { guides: false, news: false });
  assert.deepEqual(registry.paths, []);
  assert.deepEqual(registry.list('guide'), []); assert.deepEqual(registry.cards('guide'), []);
  for (const r of records) assert.equal(registry.find(r.canonicalPath), undefined);
  const serialized = JSON.stringify(registry);
  for (const r of records) { assert.ok(!serialized.includes(r.title)); assert.ok(!serialized.includes(r.canonicalPath)); }
});
test('draft copy cannot be released by changing state or inserting a TBD byline', () => {
  for (const r of records) {
    const candidate = structuredClone(r); candidate.state = 'published';
    candidate.contributors = [{ name: 'TBD', role: 'writer', consent: false, identityRef: '', profile: null }];
    assert.throws(() => createPublicRegistry(records.map(other => other.id === r.id ? candidate : other)), /Invalid content registry/);
  }
});
test('review packet binds all six exact revisions; later copy changes invalidate fingerprints', () => {
  const manifest = JSON.parse(readFileSync('docs/content/c3-review/manifest.json', 'utf8'));
  for (const r of records) {
    const entry = manifest.guides.find(g => g.id === r.id);
    assert.equal(entry.fingerprint, contentFingerprint(r)); assert.equal(entry.approval, null);
    const changed = structuredClone(r); changed.summary += ' Changed.';
    assert.notEqual(entry.fingerprint, contentFingerprint(changed));
  }
});

