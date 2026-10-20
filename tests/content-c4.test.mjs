import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editorialLoader} from '../scripts/content-c3-review.mjs';
const load=editorialLoader();
const records=load('@/content/editorial/records').draftContentRecords;
const {contentFingerprint,createPublicRegistry}=load('@/lib/content/policy');
const story=records.find(r=>r.id==='N-ES-BMSD-2026');
test('C4 adds exactly one private factual story and preserves all owner-approved guide fingerprints',()=>{
 assert.equal(records.length,7); assert.equal(story.format,'story'); assert.equal(story.kind,'news');
 const approved=JSON.parse(readFileSync('docs/content/c3-review/owner-editorial-approval.json','utf8'));
 for(const g of approved.guides) assert.equal(contentFingerprint(records.find(r=>r.id===g.id)),g.fingerprint);
 assert.equal(story.state,'draft'); assert.equal(story.publishedAt,null); assert.equal(story.release,null);
 assert.deepEqual(story.contributors,[]); assert.equal(story.checks.attributionComplete,false);
 assert.equal(story.news.period,null); assert.equal(story.news.timezone,'Asia/Kolkata');
 assert.ok(story.sources.length >= 6); assert.ok(story.sources.filter(s=>s.primary).length >= 6); assert.ok(story.sources.every(s=>Date.parse(s.accessedAt)<=Date.now()));
 assert.equal(story.media.length,0);
});
test('podium arithmetic and named primary source mapping stay consistent',()=>{
 const table=story.body.find(b=>b.type==='table');
 assert.deepEqual(table.rows.slice(0,3).map(row=>row[1]),['SOUL','Gladiators Esports','iQOO 8BIT']);
 assert.equal(table.rows.length,16);
 assert.deepEqual(table.rows.map(row=>Number(row[0])),Array.from({length:16},(_,i)=>i+1));
 assert.equal(table.rows.filter(row=>row[7]==='Qualified').length,6);
 assert.equal(Number(table.rows[5][5])-Number(table.rows[6][5]),1);
 assert.equal(table.rows.reduce((sum,row)=>sum+Number(row[6]),0),18);
 assert.ok(story.sources.some(s=>s.id==='soul-pmgc'&&s.primary));
 assert.ok(story.sources.some(s=>s.id==='publisher-pmgc-host'&&s.primary));
 assert.ok(story.body.some(b=>b.type==='paragraph'&&b.text.some(t=>t.text.includes('not a direct place in the Grand Finals'))));
 for(const row of table.rows) assert.equal(Number(row[3])+Number(row[4]),Number(row[5]));
 assert.equal(Number(table.rows[0][5])-Number(table.rows[1][5]),14);
 assert.equal(Number(table.rows[1][5])-Number(table.rows[2][5]),1);
 assert.ok(story.news.results.every(r=>story.sources.some(s=>s.id===r.sourceId&&s.primary)));
 assert.ok(story.body.some(b=>b.type==='paragraph'&&b.text.some(t=>t.text.includes('negative points'))));
});
test('news draft cannot leak via inventories or a naive published state change',()=>{
 const registry=createPublicRegistry(records);
 assert.deepEqual(registry.paths,[]); assert.deepEqual(registry.navigation,{guides:false,news:false});
 assert.equal(registry.find(story.canonicalPath),undefined); assert.deepEqual(registry.cards('news'),[]);
 const bad=structuredClone(story); bad.state='published';
 assert.throws(()=>createPublicRegistry(records.map(r=>r.id===bad.id?bad:r)),/Invalid content registry/);
 const manifest=JSON.parse(readFileSync('docs/content/c4-review/manifest.json','utf8'));
 assert.equal(manifest.fingerprint,contentFingerprint(story));
});


test('turning points preserve sourced arithmetic and keep uncertain incident details out of factual prose',()=>{
 const headings=story.body.filter(b=>b.type==='heading');
 assert.equal(story.revision,3);
 assert.equal(headings.filter(b=>['day-one-rehosts','gladiators-comeback','soul-day-two-finale','smash-race','v1ba-one-point'].includes(b.id)).length,5);
 assert.ok(headings.findIndex(b=>b.id==='top-moments') < headings.findIndex(b=>b.id==='bmic-qualification'));
 const prose=story.body.filter(b=>b.type==='paragraph').flatMap(b=>b.text.map(t=>t.text)).join(' ');
 assert.match(prose,/18 points/); assert.match(prose,/20-point Chicken Dinner/); assert.match(prose,/126-point target/);
 assert.match(prose,/level with Outrage on 123/);
 assert.match(prose,/nine-finish Chicken Dinner/); assert.match(prose,/Ralphie, went down in Molotov flames/); assert.match(prose,/no ninth finish was added/); assert.doesNotMatch(prose,/deliberately|guaranteed.{0,20}qualif/i); for(const id of ['kie-day-one-original-match-four','kie-day-three-closing-fight']) assert.equal(story.sources.find(s=>s.id===id)?.primary,true);
 for(const id of ['te-rehosts','te-day-one-table','sk-day-two-report','sd-day-three-report','te-title-report']) assert.equal(story.sources.find(s=>s.id===id)?.primary,false);
 assert.deepEqual(createPublicRegistry(records).paths,[]);
});
