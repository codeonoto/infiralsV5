import test from 'node:test';
import assert from 'node:assert/strict';
import {newEditorArticle,patchEditorArticle} from '../src/lib/admin/article-editor-model.ts';
import {articleBylineDate} from '../src/lib/content/format.ts';
import {validPreviewArticle} from '../src/lib/admin/article-preview-store.ts';

test('coverage starts on the publish day and follows changes until explicitly unlinked',()=>{
 const draft=newEditorArticle('news');
 assert.equal(draft.showPublishedTime,false);
 assert.equal(draft.coverageDate,draft.publishedAt.slice(0,10));
 const moved=patchEditorArticle(draft,{publishedAt:'2026-11-03T18:27'});
 assert.equal(moved.coverageDate,'2026-11-03');
 const unlinked=patchEditorArticle(moved,{coverageFollowsPublish:false});
 const custom=patchEditorArticle(unlinked,{coverageDate:'2026-11-01'});
 assert.equal(patchEditorArticle(custom,{publishedAt:'2026-11-04T18:27'}).coverageDate,'2026-11-01');
 const reset=patchEditorArticle(custom,{coverageFollowsPublish:true});
 assert.equal(reset.coverageDate,'2026-11-03');
 assert.equal(draft.coverageDate,draft.publishedAt.slice(0,10));
});

test('switching to News initializes coverage without overwriting an existing custom day',()=>{
 const guide=newEditorArticle('guide');
 assert.equal(guide.coverageDate,'');
 const news=patchEditorArticle(guide,{kind:'news'});
 assert.equal(news.coverageDate,guide.publishedAt.slice(0,10));
 const legacy={...news,coverageFollowsPublish:undefined,coverageDate:'2026-01-01'};
 assert.equal(patchEditorArticle(legacy,{publishedAt:'2026-11-04T12:00'}).coverageDate,'2026-01-01');
});

test('Blog and Guide show publication dates; News shows coverage with no time by default',()=>{
 const publishedAt='2026-10-28T20:00:00Z';
 for(const kind of ['blog','guide']){
  const date=articleBylineDate({kind,publishedAt,coverageDate:'2026-10-25'});
  assert.equal(date.label,'Published');
  assert.equal(date.value,'2026-10-29');
  assert.equal(date.text,'29 Oct 2026');
 }
 const news=articleBylineDate({kind:'news',publishedAt,coverageDate:'2026-10-25'});
 assert.equal(news.label,'Coverage date');
 assert.equal(news.value,'2026-10-25');
 assert.equal(news.text,'25 Oct 2026');
 assert.equal(articleBylineDate({kind:'news',publishedAt}).value,'2026-10-29');
});

test('time is explicit, uses IST, and the preview API rejects invalid schedule flags',()=>{
 const shown=articleBylineDate({kind:'guide',publishedAt:'2026-10-28T20:00:00Z',showPublishedTime:true});
 assert.equal(shown.value,'2026-10-29T01:30:00+05:30');
 assert.match(shown.text,/29 Oct 2026.*1:30 am IST/);
 const coverage=articleBylineDate({kind:'news',publishedAt:'2026-10-28T20:00:00Z',coverageDate:'2026-10-25',showPublishedTime:true});
 assert.equal(coverage.value,'2026-10-25T01:30:00+05:30');
 const draft=newEditorArticle();
 assert.equal(validPreviewArticle({...draft,showPublishedTime:true,coverageFollowsPublish:false}),true);
 assert.equal(validPreviewArticle({...draft,showPublishedTime:'yes'}),false);
 assert.equal(validPreviewArticle({...draft,coverageFollowsPublish:'yes'}),false);
});
