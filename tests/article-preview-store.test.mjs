import test from 'node:test';
import assert from 'node:assert/strict';
import {saveArticlePreview,readArticlePreview,validPreviewArticle,articlePreviewErrors} from '../src/lib/admin/article-preview-store.ts';
import {newEditorArticle,articleCompletion} from '../src/lib/admin/article-editor-model.ts';

test('reader previews reject invented dates and placeholder or unsafe source URLs',()=>{
 const draft=newEditorArticle();
 assert.deepEqual(articlePreviewErrors(draft),[]);
 for(const publishedAt of ['', '2026-02-31T12:00', 'invalid', '2026-10-29'])assert.ok(articlePreviewErrors({...draft,publishedAt}).length);
 for(const url of ['#','javascript:alert(1)','not-a-url','https://user:pass@example.com'])assert.ok(articlePreviewErrors({...draft,sources:[{id:'source',title:'Source',url,publisher:''}]}).length);
 assert.deepEqual(articlePreviewErrors({...draft,sources:[{id:'source',title:'Source',url:'https://example.com/source',publisher:''}]}),[]);
 // Incomplete drafts still save; they cannot silently produce a misleading reader preview.
 assert.equal(validPreviewArticle({...draft,publishedAt:''}),true);
});

test('preview snapshots are actor-bound, immutable, expiring and capped per editor',()=>{
 const draft=newEditorArticle();
 const token=saveArticlePreview('actor-a',draft,1000);
 assert.equal(readArticlePreview('actor-b',token,1001),null);
 const copy=readArticlePreview('actor-a',token,1001);copy.title='Changed';
 assert.equal(readArticlePreview('actor-a',token,1002).title,'');
 assert.equal(readArticlePreview('actor-a',token,1000+30*60000),null);
 const tokens=Array.from({length:4},(_,i)=>saveArticlePreview('actor-cap',draft,2000+i));
 assert.equal(readArticlePreview('actor-cap',tokens[0],2005),null);
 assert.ok(readArticlePreview('actor-cap',tokens[3],2005));
});
test('preview validation rejects unsafe media and unbounded fields',()=>{
 const draft=newEditorArticle();assert.equal(validPreviewArticle(draft),true);
 const media={src:'javascript:alert(1)',alt:'Alt',caption:'',credit:''};
 assert.equal(validPreviewArticle({...draft,banner:media}),false);
 assert.equal(validPreviewArticle({...draft,banner:{...media,src:'//other-host/image.png'}}),false);
 assert.equal(validPreviewArticle({...draft,banner:{...media,src:'/assets/cover.webp'}}),true);
 assert.equal(validPreviewArticle({...draft,accent:'red;position:fixed'}),false);
 assert.equal(validPreviewArticle({...draft,relatedIds:['1','2','3','4']}),false);
 assert.equal(validPreviewArticle({...draft,sections:[{...draft.sections[0],imageWidth:200}]}),false);
});
test('progress follows five field and publication steps',()=>{
 const draft=newEditorArticle();assert.equal(articleCompletion(draft).percent,0);
 Object.assign(draft,{title:'Title',summary:'Summary',topic:'minecraft',author:'Existing author',banner:{src:'/a.webp',alt:'Cover',caption:'',credit:''},sources:[{id:'source-1',title:'Source',url:'https://example.com/source',publisher:''}],relatedIds:['N-GAME-MW4-LAUNCH-20261022']});
 Object.assign(draft.sections[0],{title:'Section',text:'Text'});
 assert.equal(articleCompletion(draft).percent,80);
 assert.equal(articleCompletion(draft,structuredClone(draft)).percent,100);
 draft.banner.alt='';
 assert.equal(articleCompletion(draft).cover,false);
 assert.equal(articleCompletion(draft).review,false);
 assert.ok(articleCompletion(draft).issues.some(issue=>issue.key==='bannerAlt'));
 draft.banner=null;assert.equal(articleCompletion(draft).cover,false);
});

test('section code blocks survive preview snapshots and validate bounded plain text',()=>{
 const draft=newEditorArticle('guide');
 draft.sections[0].title='Console commands';
 const block={id:'code-1',caption:'Run after startup.',language:'text',text:'plugins\nstop\n<script>example</script>'};
 draft.sections[0].codeBlocks=[block];
 assert.equal(validPreviewArticle(draft),true);
 assert.equal(articleCompletion(draft).sections,true);
 const token=saveArticlePreview('code-editor',draft);
 assert.deepEqual(readArticlePreview('code-editor',token).sections[0].codeBlocks,[block]);
 assert.equal(validPreviewArticle({...draft,sections:[{...draft.sections[0],codeBlocks:[{...block,text:23}]}]}),false);
 assert.equal(validPreviewArticle({...draft,sections:[{...draft.sections[0],codeBlocks:Array(21).fill(block)}]}),false);
 assert.equal(validPreviewArticle({...draft,sections:[{...draft.sections[0],codeBlocks:[{...block,language:'x'.repeat(101)}]}]}),false);
});
