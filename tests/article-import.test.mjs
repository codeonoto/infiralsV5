import test from 'node:test';
import assert from 'node:assert/strict';
import {articleImportMinimumWords,articleImportTemplate,articleImagePlaceholders,articleWordCount,parseArticleImport,articleImportLimit} from '../src/lib/admin/article-import.ts';
import {validPreviewArticle} from '../src/lib/admin/article-preview-store.ts';
import {articleAiBrief} from '../src/lib/admin/article-import-brief.ts';

const topics=[{id:'games',kind:'news',label:'Games',accent:'#123456'},{id:'creator',kind:'guide',label:'Creator',accent:'#234567'},{id:'wellbeing',kind:'blog',label:'Wellbeing',accent:'#345678'}];
const filler=(count=780)=>Array.from({length:count},(_,index)=>`fact${index%7+1}`).join(' ');
function fixture(kind='news'){
  const file=articleImportTemplate(kind,topics);
  Object.assign(file.article,{title:'Imported article',summary:'A summary supplied by the user.',sections:[{title:'First section',text:`${filler()} A **formatted** paragraph. Source.[^1]`,codeBlocks:[],children:[]}],sources:[{title:'Source',url:'https://example.com/source',publisher:'Example'}]});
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
  file.article.sections[0].text=`  ${filler()} Text with \`path/file.txt\`.[^1]\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n`;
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

test('rich import blocks validate, get fresh ids and count toward the minimum length',()=>{
  const file=fixture();
  file.article.sections=[{
    title:'Rich section',
    children:[],
    blocks:[
      {type:'text',text:filler(780)+' Cited claim.[^1]'},
      {type:'quote',text:'A verified quote.',attribution:'A Person',role:'Coach',sourceUrl:''},
      {type:'callout',tone:'tip',title:'Tip',text:'A useful aside.'},
      {type:'table',caption:'Comparison',columns:['A','B'],rows:[['one','two']],highlightRows:[0]},
      {type:'stats',title:'Numbers',items:[{label:'Points',value:'128',note:'Day two'}]},
      {type:'timeline',title:'Timeline',items:[{label:'01',title:'Start',text:'It began.'}]},
      {type:'cta',title:'Read next',links:[{label:'Guides',href:'/guides',variant:'primary'}]},
      {type:'checklist',title:'Key points',items:['First point']},
      {type:'faq',title:'Questions',items:[{question:'Why?',answer:'Because the source says so.'}]},
      {type:'facts',title:'Quick facts',items:[{label:'Event',value:'BMIC 2026'}]},
      {type:'countdown',title:'Countdown',target:'2026-12-01T18:00',note:'Doors open early.',endedText:'Started.'},
      {type:'poll',title:'Reader poll',question:'Which map?',options:['Erangel','Miramar']},
      {type:'code',caption:'Command',language:'bash',text:'npm run dev'},
    ],
  }];
  const draft=parse(file);
  const blocks=draft.sections[0].blocks;
  assert.deepEqual(blocks.map(block=>block.type),['text','quote','callout','table','stats','timeline','cta','checklist','faq','facts','countdown','poll','code']);
  assert.ok(blocks.every(block=>block.id));
  assert.ok(blocks.filter(block=>block.type==='poll')[0].options.every(option=>option.id));
  assert.ok(articleWordCount(draft)>=articleImportMinimumWords);
  assert.equal(validPreviewArticle(draft),true);
  const unknown=fixture();
  unknown.article.sections=[{title:'Bad',blocks:[{type:'image',image:null,placement:'above'}],children:[]}];
  assert.throws(()=>parse(unknown),/not supported by the importer/);
});

test('short AI replies are rejected using the reference article length and the requested minimum',()=>{
  const short=fixture();
  short.article.sections[0].text='A short article with only a few words.';
  assert.throws(()=>parse(short),new RegExp(`at least ${articleImportMinimumWords}`));
  const longer=fixture();
  longer._minimumWords=1200;
  assert.throws(()=>parse(longer),/at least 1,200 words/);
});

test('oversized and excessive nesting or section counts are rejected',()=>{
  assert.throws(()=>parseArticleImport(' '.repeat(articleImportLimit+1),topics),/smaller than 3 MB/);
  const file=fixture(),section=file.article.sections[0];
  file.article.sections=Array.from({length:81},()=>section);assert.throws(()=>parse(file),/between 0 and 80/);
  file.article.sections=[section];section.children=[{...section,children:[{...section,children:[{...section,children:[{...section,children:[]}]}]}]}];
  assert.throws(()=>parse(file),/four section levels/);
});



test('AI brief carries the skills, reference length, minimum words and rich-block guidance',()=>{
  const brief=articleAiBrief('news',topics,1100);
  assert.match(brief,/humanizer\.md/);
  assert.match(brief,/seo-audit\.md/);
  assert.match(brief,/1,100 words/);
  assert.match(brief,/infirals\.article\.v2/);
  assert.match(brief,/quick facts|facts/);
  assert.match(brief,/poll/);
  assert.match(brief,/696 words/);
  assert.match(brief,/\[\^1\]/);
  assert.match(brief,/sources/);
  assert.match(brief,/download/);
  assert.match(brief,/copyable/);
  assert.match(articleAiBrief('news',topics,100),/700 words/);
  const template=articleImportTemplate('news',topics,1100);
  assert.equal(template._minimumWords,1100);
  assert.match(template._instructions.join(' '),/humanizer/);
});

test('AI image markers survive import as editable shot notes',()=>{
  const marker='[IMAGE: Vertical infographic comparing the three launch maps | type: infographic | orientation: portrait | alt: Three maps compared]';
  const file=fixture();
  file.article.sections=[{title:'Maps',text:`${filler()}\n\n${marker}\n\nMore context for the section.[^1]`,codeBlocks:[],children:[]}];
  const draft=parse(file);
  assert.deepEqual(articleImagePlaceholders(draft),[marker]);
  assert.ok(draft.sections[0].text.includes(marker));
  assert.equal(validPreviewArticle(draft),true);
  const template=articleImportTemplate('news',topics);
  assert.ok(template._imageGuide.marker.startsWith('[IMAGE:'));
  assert.ok(template._imageGuide.examples.length>=2);
  assert.ok(template._instructions.some(line=>line.includes('[IMAGE:')));
  assert.match(articleAiBrief('news',topics,800),/\[IMAGE:/);
});


test('poll expiry survives import and must be a real IST time when enabled',()=>{
  const file=fixture();
  file.article.sections=[{
    title:'Poll section',
    children:[],
    blocks:[
      {type:'text',text:filler(760)+' Cited claim.[^1]'},
      {type:'poll',title:'Reader poll',question:'Which map?',options:['Erangel','Miramar'],expiresEnabled:true,expiresAt:'2027-01-01T23:59'},
    ],
  }];
  const draft=parse(file);
  const poll=draft.sections[0].blocks.find(block=>block.type==='poll');
  assert.equal(poll.expiresEnabled,true);
  assert.equal(poll.expiresAt,'2027-01-01T23:59');
  assert.equal(validPreviewArticle(draft),true);
  const missing=fixture();
  missing.article.sections=[{title:'Poll section',children:[],blocks:[{type:'text',text:filler(760)+' Cited claim.[^1]'},{type:'poll',title:'Reader poll',question:'Which map?',options:['A','B'],expiresEnabled:true,expiresAt:''}]}];
  assert.throws(()=>parse(missing),/expiresAt/);
  assert.ok(articleImportTemplate('news',topics)._blockGuide.poll.shape.expiresEnabled===false);
});



test('imports with sources require matching inline citations',()=>{
  const missing=fixture();
  missing.article.sections[0].text=filler();
  assert.throws(()=>parse(missing),/no inline citations/);
  const invalid=fixture();
  invalid.article.sections[0].text=`${filler()} Claim.[^2]`;
  assert.throws(()=>parse(invalid),/has no matching source/);
  const valid=fixture();
  valid.article.sections[0].text=`${filler()} Claim.[^1]`;
  assert.equal(valid.article.sections[0].text.endsWith('Claim.[^1]'),true);
  assert.equal(parse(valid).id.startsWith('local:'),true);
});


test('pasted AI replies with prose or a fenced JSON block import cleanly',()=>{
  const file=fixture();
  const json=JSON.stringify(file);
  assert.equal(parseArticleImport('Here is the file and the copyable version:\n\n```json\n'+json+'\n```\n\nLet me know.',topics).title,'Imported article');
  assert.equal(parseArticleImport('Download ready.\n\n'+json+'\n\nThanks',topics).title,'Imported article');
});

test('AI import supports bounded resource links with manual logos',()=>{
 const file=fixture();
 const resource={type:'resources',title:'Useful apps',layout:'grid',items:[{name:'Example',description:'Official download',href:'https://example.com/download',label:'Download'}]};
 file.article.sections[0].blocks=[{type:'text',text:filler()+' Source.[^1]'},resource];
 delete file.article.sections[0].text;delete file.article.sections[0].codeBlocks;
 const draft=parse(file),block=draft.sections[0].blocks[1];
 assert.equal(block.type,'resources');assert.equal(block.items[0].logo,null);assert.equal(block.items[0].href,resource.items[0].href);assert.ok(block.items[0].id);assert.equal(validPreviewArticle(draft),true);
 for(const href of ['javascript:alert(1)','//evil.example','relative']){resource.items[0].href=href;assert.throws(()=>parse(file),/URL|path/);}
 resource.items[0].href='https://example.com';resource.items[0].logo='https://example.com/logo.png';assert.throws(()=>parse(file),/unsupported field/);
});
