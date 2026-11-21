import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyWorkspace} from '../scripts/articles/migrate-legacy.mjs';
import {editorialLoader} from '../scripts/content-c3-review.mjs';

test('legacy migration preserves every public URL and native body without publishing pending edits',()=>{
  const load=editorialLoader(),{publicContent}=load('@/lib/content/registry'),{blogPosts}=load('@/content/blog');
  const baseline=legacyWorkspace(),first=baseline.articles[0],seed=legacyWorkspace({articles:[{...first,title:'PRIVATE PENDING EDIT'}]});
  assert.equal(seed.published.length,publicContent.list('news').length+publicContent.list('guide').length+blogPosts.length);
  assert.equal(new Set(seed.published.map(row=>row.path)).size,seed.published.length);
  assert.equal(seed.articles.find(a=>a.id===first.id).title,'PRIVATE PENDING EDIT');assert.notEqual(seed.published.find(r=>r.article.id===first.id).article.title,'PRIVATE PENDING EDIT');
  for(const row of seed.published){const article=publicContent.find(row.path);if(article){assert.deepEqual(row.native.content.body,article.body);assert.deepEqual(row.native.content.sources,article.sources);assert.deepEqual(row.native.content.media,article.media);assert.equal(row.updatedAt,article.updatedAt??article.publishedAt);}else{const post=blogPosts.find(post=>'/blog/'+post.slug===row.path);assert.ok(post);assert.deepEqual(row.native.blog.sections,post.sections);assert.equal(row.updatedAt,post.published);}}
});
test('DB publication metadata retains canonical URL, original dates, real author and share image',()=>{
  const load=editorialLoader(),{publishedMetadata,publicationDates}=load('@/lib/content/published-metadata'),seed=legacyWorkspace(),row=seed.published.find(r=>r.native.content);
  const result=publishedMetadata(row,seed),dates=publicationDates(row);
  assert.equal(result.alternates.canonical,'https://infirals.in'+row.path);assert.equal(result.openGraph.type,'article');assert.equal(result.openGraph.publishedTime,dates.publishedAt);assert.equal(result.openGraph.modifiedTime,dates.updatedAt??undefined);assert.match(result.openGraph.images[0].url,/^https:\/\/infirals.in\/share\/article\//);assert.equal(result.robots.index,true);assert.equal(dates.publishedAt,row.native.content.publishedAt);
});

test('an editorial update date survives a later republication across the reader byline and metadata',()=>{
  const load=editorialLoader();
  const {publishedMetadata,publicationDates}=load('@/lib/content/published-metadata');
  const {formatContentDate,editorialUpdateDate}=load('@/lib/content/format');
  const {articleSchema}=load('@/lib/seo');
  const seed=legacyWorkspace();
  const row={...seed.published[0],native:undefined,updatedAt:'2026-11-21T17:59:31.953Z',
    article:{...seed.published[0].article,publishedAt:'2026-11-01T22:11',updatedAt:'2026-11-01T22:44',updatedAtAuto:false}};
  const dates=publicationDates(row);
  assert.equal(dates.updatedAt,'2026-11-01T17:14:00.000Z');
  assert.match(formatContentDate(dates.updatedAt),/^1 Nov 2026$/);
  assert.equal(publishedMetadata(row,seed).openGraph.modifiedTime,dates.updatedAt);
  assert.equal(articleSchema({type:'NewsArticle',path:row.path,title:row.article.title,description:'Test',...dates,authors:[]}).dateModified,dates.updatedAt);
  assert.equal(publicationDates({...row,article:{...row.article,updatedAt:row.article.publishedAt}}).updatedAt,null);
  assert.equal(publicationDates({...row,article:{...row.article,updatedAt:undefined}}).updatedAt,row.updatedAt);
  assert.equal(editorialUpdateDate('2026-02-30T13:00'),null);
});
