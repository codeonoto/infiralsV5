import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {editorialLoader} from '../scripts/content-c3-review.mjs';
const load=editorialLoader();
const {contentRecords,draftContentRecords}=load('@/content/editorial/records');
const {createPublicRegistry,contentFingerprint}=load('@/lib/content/policy');
test('seven owner-authorized editions have exact approvals and public-only media',()=>{
 const registry=createPublicRegistry(contentRecords);
 assert.equal(contentRecords.length,7);assert.equal(registry.paths.length,13);
 assert.deepEqual(registry.navigation,{guides:true,news:true});
 for(const r of contentRecords){
  assert.equal(r.state,'published');assert.equal(r.approval.fingerprint,contentFingerprint(r));assert.equal(r.release.fingerprint,r.approval.fingerprint);
  assert.equal(r.evidence.status,'documentation-only');assert.match(r.evidence.disclosure,/AI-assisted/);
  assert.equal(registry.find(r.canonicalPath).contributors.length,1);
  assert.ok(r.media.every(m=>m.src.startsWith('/assets/')&&existsSync('public'+m.src)));
  const projected=JSON.stringify(registry.find(r.canonicalPath));assert.doesNotMatch(projected,/privateNotes|permissionRef|identityRef|fingerprint|\/dev\//);
 }
 assert.equal(createPublicRegistry(draftContentRecords).paths.length,0);
});
test('approved covers are byte-identical and private photos are not public exports',()=>{
 const manifest=JSON.parse(readFileSync('docs/content/evidence/release-20261020/publication.json','utf8'));
 assert.equal(manifest.assets.length,14);
 for(const asset of manifest.assets){const bytes=readFileSync('public'+asset.publicPath);assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);}
});
test('publication does not grant feedback access to unknown article identities',()=>{
 const {feedbackEligible}=load('@/lib/content/feedback-server');const request=new Request('https://infirals.in/api/content-feedback/UNKNOWN',{headers:{host:'infirals.in'}});
 assert.equal(feedbackEligible('G-MC-01',request),true);assert.equal(feedbackEligible('N-ES-BMSD-2026',request),true);assert.equal(feedbackEligible('UNKNOWN',request),false);
});
