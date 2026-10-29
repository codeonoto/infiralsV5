import test from 'node:test';
import assert from 'node:assert/strict';
import {moveSection,reorderSection,removeSection,updateSection,istInput,newEditorArticle,imageFraming,setImageFraming,framingStyle} from '../src/lib/admin/article-editor-model.ts';
const row=(id,children=[])=>({id,title:id,text:'body',image:null,placement:'above',children});
test('reordering keeps subsections attached, ignores cross-level drops and leaves original untouched',()=>{
 const original=[row('a',[row('child')]),row('b'),row('c')];
 assert.deepEqual(reorderSection(original,'a','c').map(r=>r.id),['b','c','a']);
 assert.equal(reorderSection(original,'child','b')[0].children[0].id,'child');
 assert.deepEqual(original.map(r=>r.id),['a','b','c']);
 assert.equal(moveSection(original,'a',-1),original);
 assert.equal(moveSection(original,'b',-1)[1].children[0].id,'child');
});
test('editing and deleting nested sections preserve unrelated sections',()=>{
 const original=[row('a',[row('x'),row('y')]),row('b')];
 assert.equal(updateSection(original,'x',r=>({...r,title:'Edited'}))[0].children[0].title,'Edited');
 assert.equal(original[0].children[0].title,'x');
 assert.deepEqual(removeSection(original,'x')[0].children.map(r=>r.id),['y']);
 assert.deepEqual(removeSection(original,'a').map(r=>r.id),['b']);
});
test('publication field uses IST and new articles initialize editable sections',()=>{
 assert.equal(istInput('2026-10-28T20:00:00Z'),'2026-10-29T01:30');
 const draft=newEditorArticle('guide');assert.equal(draft.kind,'guide');assert.equal(draft.sections.length,1);assert.equal(draft.relatedIds.length,0);
 assert.match(draft.publishedAt,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
});
test('cover placements keep independent crops and the original media intact',()=>{
 const original={src:'/cover.webp',alt:'Cover',caption:'',credit:''};
 const banner=setImageFraming(original,'banner',{x:20,y:75,zoom:1.5});
 const card=setImageFraming(banner,'card',{x:80,y:10,zoom:2});
 assert.deepEqual(imageFraming(card,'banner'),{x:20,y:75,zoom:1.5});
 assert.deepEqual(imageFraming(card,'card'),{x:80,y:10,zoom:2});
 assert.deepEqual(imageFraming(card,'related'),{x:50,y:50,zoom:1});
 assert.equal(original.frames,undefined);
 assert.equal(card.src,original.src);
 const reset=setImageFraming(card,'card',{x:50,y:50,zoom:1});
 assert.deepEqual(imageFraming(reset,'banner'),imageFraming(card,'banner'));
 assert.equal(framingStyle(reset,'card').transform,'scale(1)');
});
test('framing bounds prevent uncovered edges from invalid stored settings',()=>{
 const image={src:'/cover.webp',alt:'',caption:'',credit:'',frames:{banner:{x:-20,y:400,zoom:.2},card:{x:NaN,y:Infinity,zoom:9}}};
 assert.deepEqual(imageFraming(image,'banner'),{x:0,y:100,zoom:1});
 assert.deepEqual(imageFraming(image,'card'),{x:50,y:50,zoom:3});
});
