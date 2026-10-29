import test from 'node:test';
import assert from 'node:assert/strict';
import {articleImportTemplate,parseArticleImport,articleImportLimit} from '../src/lib/admin/article-import.ts';
import {validPreviewArticle} from '../src/lib/admin/article-preview-store.ts';

const topics=[{id:'games',kind:'news',label:'Games',accent:'#123456'},{id:'creator',kind:'guide',label:'Creator',accent:'#234567'},{id:'wellbeing',kind:'blog',label:'Wellbeing',accent:'#345678'}];
function fixture(kind='news'){
  const file=articleImportTemplate(kind,topics);
  Object.assign(file.article,{title:'Imported article',summary:'A summary supplied by the user.',sections:[{title:'First section',text:'A **formatted** paragraph.',codeBlocks:[],children:[]}],sources:[{title:'Source',url:'https://example.com/source',publisher:'Example'}]});
  return file;
}
const parse=file=>parseArticleImport(JSON.stringify(file),topics);

test('AI replies may omit schema and template instructions while retaining strict article validation',()=>{
  const file=fixture();
  for(const input of [{article:file.article},file.article]){
    const draft=parse(input);
    assert.equal(draft.title,file.article.title);
    assert.equal(draft.kind,'news');
    assert.equal(draft.author,'');
    assert.equal(draft.banner,null);
    assert.equal(validPreviewArticle(draft),true);
  }
  assert.throws(()=>parse({schema:'future-version',article:file.article}),/unsupported schema/);
  assert.throws(()=>parse({...file.article,schema:'future-version'}),/unsupported schema/);
  assert.throws(()=>parse({article:{...file.article,author:'AI author'}}),/unsupported field/);
  assert.throws(()=>parse({...file.article,topic:'missing'}),/existing news topic/);
});

test('downloadable templates describe the AI workflow and keep author/images manual',()=>{
  for(const kind of ['blog','news','guide']){
    const template=articleImportTemplate(kind,topics);
    assert.equal(template.article.kind,kind);
    assert.ok(template._instructions.some(line=>line.includes('selected manually')));
    assert.equal(template._topics.length,3);
    assert.equal(template.article.author,undefined);
    assert.equal(template.article.banner,undefined);
    assert.throws(()=>parse(template),/Fill|Add text/);
  }
});

test('import creates a fresh bounded editor draft with no author, images, inferred date or publish state',()=>{
  const first=parse(fixture()),second=parse(fixture());
  assert.ok(first.id.startsWith('local:'));
  assert.notEqual(first.id,second.id);
  assert.notEqual(first.sections[0].id,second.sections[0].id);
  assert.equal(first.author,'');assert.equal(first.banner,null);
  assert.equal(first.sections[0].image,null);
  assert.equal(first.publishedAt,'');assert.equal(first.coverageDate,'');
  assert.equal(first.accent,'#123456');assert.equal(first.customAccent,false);
  assert.deepEqual(first.relatedIds,[]);
  assert.equal(first.state,undefined);
  assert.equal(validPreviewArticle(first),true);
});

test('Markdown, source details, nested sections and exact code whitespace survive import',()=>{
  const file=fixture('guide');
  file.article.sections[0].text='  Text with `path/file.txt`.\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n';
  file.article.sections[0].codeBlocks=[{caption:'Run this',language:'python',text:'    print("exact")\n'}];
  file.article.sections[0].children=[{title:'Subsection',text:'Nested text',children:[{title:'Third',text:'Third text',children:[{title:'Fourth',text:'Fourth text',children:[]}]}]}];
  const draft=parse(file);
  assert.equal(draft.sections[0].text,file.article.sections[0].text);
  assert.equal(draft.sections[0].codeBlocks[0].text,'    print("exact")\n');
  assert.equal(draft.sections[0].children[0].children[0].children[0].title,'Fourth');
  assert.equal(draft.sources[0].url,'https://example.com/source');
  assert.equal(validPreviewArticle(draft),true);
  assert.equal(parseArticleImport('```json\n'+JSON.stringify(file)+'\n```',topics).title,'Imported article');
});

test('imports reject unknown versions/topics, executable-looking fields, manual fields and unsafe sources',()=>{
  assert.throws(()=>parseArticleImport('not json',topics),/not valid JSON/);
  for(const change of [file=>file.schema='unknown',file=>file.article.topic='missing',file=>file.article.kind='unknown',file=>file.article.author='AI author',file=>file.article.banner={src:'https://example.com/image.png'},file=>file.article.id='existing-article',file=>file.execute='anything',file=>file.article.sections[0].image='photo',file=>file.article.sections[0].text='![Photo](https://example.com/photo.png)']){
    const file=fixture();change(file);assert.throws(()=>parse(file));
  }
  for(const url of ['#','javascript:alert(1)','https://user:password@example.com']){
    const file=fixture();file.article.sources[0].url=url;assert.throws(()=>parse(file),/complete http or https/);
  }
});

test('dates use IST, linked coverage follows the chosen publish date, impossible dates never normalize silently',()=>{
  const file=fixture();file.article.publishedAt='2026-10-29T13:25';
  assert.equal(parse(file).coverageDate,'2026-10-29');
  file.article.coverageDate='2026-10-28';assert.throws(()=>parse(file),/coverageFollowsPublish/);
  file.article.coverageFollowsPublish=false;assert.equal(parse(file).coverageDate,'2026-10-28');
  file.article.publishedAt='2026-02-31T00:00';assert.throws(()=>parse(file),/valid YYYY/);
  file.article.publishedAt='';file.article.coverageDate='2026-02-31';assert.throws(()=>parse(file),/valid YYYY/);
});

test('oversized and excessive nesting or section counts are rejected',()=>{
  assert.throws(()=>parseArticleImport(' '.repeat(articleImportLimit+1),topics),/smaller than 2 MB/);
  const file=fixture(),section=file.article.sections[0];
  file.article.sections=Array.from({length:81},()=>section);assert.throws(()=>parse(file),/at most 80/);
  file.article.sections=[section];section.children=[{...section,children:[{...section,children:[{...section,children:[{...section,children:[]}]}]}]}];
  assert.throws(()=>parse(file),/four section levels/);
});
