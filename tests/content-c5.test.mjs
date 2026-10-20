import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editorialLoader} from '../scripts/content-c3-review.mjs';
const load=editorialLoader();
const records=load('@/content/editorial/records').draftContentRecords;
const {createPublicRegistry,contentFingerprint}=load('@/lib/content/policy');
test('C5 preserves the seven exact editorial revisions and no publication authority',()=>{
 const guides=JSON.parse(readFileSync('docs/content/c3-review/owner-editorial-approval.json','utf8')).guides;
 const news=JSON.parse(readFileSync('docs/content/c4-review/manifest.json','utf8'));
 for(const r of records){
  const expected=r.kind==='guide'?guides.find(g=>g.id===r.id):news;
  assert.equal(contentFingerprint(r),expected.fingerprint);
  assert.equal(r.publishedAt,null);assert.equal(r.release,null);assert.deepEqual(r.contributors,[]);
 }
 assert.deepEqual(createPublicRegistry(records).navigation,{guides:false,news:false});
});
test('real draft TOCs, sources and paired related records have valid destinations',()=>{
 for(const r of records){
  const anchors=r.body.filter(b=>b.type==='heading'||b.type==='step').map(b=>b.id);
  assert.equal(new Set(anchors).size,anchors.length);
  for(const b of r.body){if(b.type==='source') assert.ok(r.sources.some(s=>s.id===b.sourceId));if(b.type==='image') assert.ok(r.media.some(m=>m.id===b.mediaId));}
  assert.ok(r.relatedIds.every(id=>records.some(target=>target.id===id&&target.id!==r.id)));
  for(const source of r.sources) assert.equal(new URL(source.url).protocol,'https:');
 }
});
test('draft review stays behind independent development/loopback guards with no JSON-LD',()=>{
 const page=readFileSync('src/app/dev/content-c1/[[...view]]/page.tsx','utf8');
 const review=readFileSync('src/components/dev/content-c2/draft-review.tsx','utf8');
 assert.ok(page.indexOf('process.env.NODE_ENV !== "development"')<page.indexOf('import("@/components/dev/content-c2/draft-review")'));
 assert.match(review,/process\.env\.NODE_ENV !== "development"/);
 assert.match(review,/publishedAt: ""/); assert.doesNotMatch(review,/application\/ld\+json|identityRef:|privateNotes:/);
 const blocks=readFileSync('src/components/content/blocks.tsx','utf8');
 assert.match(blocks,/minWidth: Math\.max\(580, b\.columns\.length \* 100\)/);
});
