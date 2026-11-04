import test from 'node:test';
import assert from 'node:assert/strict';
import {altFromImageName,articleCompletion,articleImages,autoUpdateStamp,newBlock,newEditorArticle,normalizeEditorArticle,sectionBlocks,sectionImages,videoIdFromInput} from '../src/lib/admin/article-editor-model.ts';
import {validPreviewArticle,saveArticlePreview,readArticlePreview} from '../src/lib/admin/article-preview-store.ts';
import {articlePublishErrors} from '../src/lib/admin/article-workspace.ts';

const image=(name='photo.webp')=>({src:`/article-media/${name}`,alt:'Alt text',caption:'',credit:''});
const section=(blocks)=>({id:'section-1',title:'A section',blocks,text:'',image:null,placement:'above',children:[]});
const makeArticle=(section)=>( {...newEditorArticle('news'),title:'Article',summary:'Summary',author:'Author',topic:'games',publishedAt:'2026-10-01T10:00',coverageDate:'2026-10-01',banner:{...image(),alt:'Cover alt'},sections:[section],sources:[{id:'source-1',title:'Source',url:'https://example.com',publisher:''}],relatedIds:['N-GAME-MW4-LAUNCH-20261022']});
const allBlocks=()=>[
 {id:'text-1',type:'text',text:'A paragraph with `code` and **bold**.'},
 {id:'image-1',type:'image',image:{...image(),width:1600,height:900},placement:'above',width:100},
 {id:'gallery-1',type:'gallery',layout:'mosaic',images:[image('a.webp'),image('b.webp')]},
 {id:'slideshow-1',type:'slideshow',images:[image('c.webp'),image('d.webp')],autoplay:true,interval:5000,showCaptions:true},
 {id:'quote-1',type:'quote',text:'A quote.',attribution:'Someone',role:'Coach',sourceUrl:'https://example.com/quote'},
 {id:'callout-1',type:'callout',tone:'tip',title:'Tip',text:'Text'},
 {id:'table-1',type:'table',caption:'Table',columns:['A','B'],rows:[['1','2']],highlightRows:[0]},
 {id:'video-1',type:'video',provider:'youtube',videoId:'dQw4w9WgXcQ',title:'Video',caption:''},
 {id:'code-1',type:'code',caption:'Code',language:'text',text:'npm run dev'},
 {id:'stats-1',type:'stats',title:'Numbers',items:[{label:'Points',value:'128',note:'Day 2'}]},
 {id:'timeline-1',type:'timeline',title:'Timeline',items:[{label:'01',title:'Start',text:'Text'}]},
 {id:'cta-1',type:'cta',title:'Read next',links:[{label:'Guide',href:'/guides/minecraft/java-smp-server-setup',variant:'primary'}]},
 {id:'teams-1',type:'teams',title:'Teams',layout:'grid',showPlayers:true,items:[{id:'team-1',name:'Nongshim RedForce',code:'NS',logo:'/dev/esports-studio-media/'+ 'a'.repeat(64)+'.webp',href:'/esports',players:['Player']}]},
 {id:'resources-1',type:'resources',title:'App links',layout:'rows',items:[{id:'app-1',name:'Example app',description:'Desktop download',logo:image('app-logo.webp'),href:'https://example.com/download',label:'Download'}]},
 {id:'related-1',type:'related',title:'Read next',ids:['N-GAME-PBZ-20261022']},
 {id:'source-1',type:'source',sourceId:'source-1'},
 {id:'faq-1',type:'faq',title:'Questions',items:[{question:'Question?',answer:'Answer.'}]},
 {id:'compare-1',type:'compare',title:'Before and after',before:image('before.webp'),after:image('after.webp'),beforeLabel:'Before',afterLabel:'After',caption:'Difference'},
 {id:'checklist-1',type:'checklist',title:'Key points',items:['First point','Second point']},
 {id:'poster-1',type:'image',image:{...image('poster.webp'),width:1080,height:1350},placement:'above',width:100,presentation:'poster',framing:{x:38,y:56,zoom:1.2}},
 {id:'facts-1',type:'facts',title:'Match facts',items:[{label:'Event',value:'BMIC 2026'},{label:'Result',value:'2–1'}]},
 {id:'countdown-1',type:'countdown',title:'Starts in',target:'2026-12-01T18:00',note:'Doors open early.',endedText:'The event has started.'},
 {id:'hotspots-1',type:'hotspots',title:'Map notes',image:image('map.webp'),points:[{id:'point-1',x:42,y:55,label:'Stage 2',text:'Final circle here.',href:''}]},
 {id:'poll-1',type:'poll',title:'Reader poll',question:'Which map next?',options:[{id:'option-1',label:'Erangel'},{id:'option-2',label:'Miramar'}]},
];

test('legacy sections convert to ordered blocks and normalization keeps drafts stable',()=>{
 const legacy={id:'legacy',title:'Legacy',text:'Body',image:image(),imageWidth:80,codeBlocks:[{id:'code',caption:'',language:'text',text:'code'}],placement:'right',children:[]};
 assert.deepEqual(sectionBlocks(legacy).map(block=>block.type),['image','text','code']);
 const article=normalizeEditorArticle(makeArticle(legacy));
 assert.equal(Array.isArray(article.sections[0].blocks),true);
 assert.deepEqual(normalizeEditorArticle(article),article);
});

test('image alt auto-fills from the file name and stays editable',()=>{
 assert.equal(altFromImageName('mw4-launch-map_01.webp'),'Mw4 launch map 01');
 assert.equal(altFromImageName('C:\\Users\\me\\soul-podium.PNG'),'Soul podium');
 assert.equal(altFromImageName('',),'Article image');
 assert.equal(altFromImageName('x'),'X');
});

test('YouTube ids parse from URLs and bare ids; invalid input is rejected',()=>{
 assert.equal(videoIdFromInput('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),'dQw4w9WgXcQ');
 assert.equal(videoIdFromInput('https://youtu.be/dQw4w9WgXcQ?t=30'),'dQw4w9WgXcQ');
 assert.equal(videoIdFromInput('dQw4w9WgXcQ'),'dQw4w9WgXcQ');
 assert.equal(videoIdFromInput('https://example.com/nope'),'');
});

test('block-based articles validate, snapshot and complete when sources and related exist',()=>{
 const draft=makeArticle(section(allBlocks()));
 assert.equal(validPreviewArticle(draft),true);
 assert.equal(articleCompletion(draft).review,true);
 assert.equal(articleImages(draft).length,11);
 assert.equal(sectionImages(draft.sections[0]).length,10);
 const token=saveArticlePreview('blocks-editor',draft);
 const saved=readArticlePreview('blocks-editor',token);
 assert.deepEqual(saved.sections[0].blocks.map(block=>block.type),allBlocks().map(block=>block.type));
});

test('each new block factory starts valid and the section stays editable',()=>{
 for(const type of ['text','image','gallery','slideshow','quote','callout','table','video','code','stats','timeline','cta','teams','resources','related','source','faq','compare','checklist','facts','countdown','hotspots','poll'] ){
  const block=newBlock(type);
  assert.equal(validPreviewArticle(makeArticle(section([block]))).valueOf(),true,type);
 }
});

test('review reports the missing image alt, source and related article instead of hiding them',()=>{
 const draft=makeArticle(section([{id:'image-1',type:'image',image:{...image(),alt:''},placement:'above',width:100}]));
 draft.banner={...draft.banner,alt:''};
 draft.sources=[];draft.relatedIds=[];
 const completion=articleCompletion(draft);
 assert.equal(completion.review,false);
 const keys=completion.issues.map(issue=>issue.key);
 assert.ok(keys.includes('bannerAlt'));
 assert.ok(keys.includes('section-image-alt-section-1'));
 assert.ok(keys.includes('sources'));
 assert.ok(keys.includes('related'));
 assert.equal(completion.issues.find(issue=>issue.key==='bannerAlt').tab,'cover');
});

test('publish blocks missing alt even when forced, with per-field issues',()=>{
 const draft=makeArticle(section([{id:'image-1',type:'image',image:{...image(),alt:''},placement:'above',width:100}]));
 const issues=articlePublishErrors(draft,true);
 assert.ok(issues.some(issue=>issue.tab==='sections'&&issue.message.includes('alt text')));
 const noBannerAlt={...draft,banner:{...draft.banner,alt:''}};
 assert.ok(articlePublishErrors(noBannerAlt,true).some(issue=>issue.tab==='cover'));
 assert.deepEqual(articlePublishErrors(makeArticle(section([newBlock('text')])),true),[]);
});

test('unsafe block content is rejected by validation',()=>{
 const draft=makeArticle(section([{id:'cta-1',type:'cta',title:'',links:[{label:'Bad',href:'javascript:alert(1)',variant:'primary'}]}]));
 assert.equal(validPreviewArticle(draft),false);
 const badVideo=makeArticle(section([{id:'video-1',type:'video',provider:'youtube',videoId:'nope',title:'',caption:''}]));
 assert.equal(validPreviewArticle(badVideo),false);
 const duplicate=makeArticle(section([{...newBlock('text'),id:'same'},{...newBlock('text'),id:'same'}]));
 assert.equal(validPreviewArticle(duplicate),false);
 const tooManyImages=makeArticle(section([{id:'g','type':'gallery',layout:'grid-2',images:Array.from({length:11},(_,index)=>image(`p${index}.webp`))}]));
 assert.equal(validPreviewArticle(tooManyImages),false);
 const unsafeCompare=makeArticle(section([{id:'c-1',type:'compare',title:'',before:{...image(),src:'javascript:alert(1)'},after:image(),beforeLabel:'Before',afterLabel:'After',caption:''}]));
 assert.equal(validPreviewArticle(unsafeCompare),false);
 const tooManyFaq=makeArticle(section([{id:'f-1',type:'faq',title:'Q',items:Array.from({length:13},()=>({question:'Q',answer:'A'}))}]));
 assert.equal(validPreviewArticle(tooManyFaq),false);
});

test('modern blocks report missing content and require alt on comparison images',()=>{
 const emptyFaq=makeArticle(section([{id:'faq-empty',type:'faq',title:'Questions',items:[{question:'',answer:''}]}]));
 const faqIssues=articleCompletion(emptyFaq).issues.map(issue=>issue.label).join(' ');
 assert.ok(faqIssues.includes('Complete every question and answer'));
 const emptyChecklist=makeArticle(section([{id:'check-empty',type:'checklist',title:'',items:['']}]));
 assert.ok(articleCompletion(emptyChecklist).issues.some(issue=>issue.label.includes('checklist')));
 const missingCompare=makeArticle(section([{id:'compare-empty',type:'compare',title:'Before and after',before:null,after:null,beforeLabel:'Before',afterLabel:'After',caption:''}]));
 assert.ok(articleCompletion(missingCompare).issues.some(issue=>issue.label.includes('before image')));
 const missingAlt=makeArticle(section([{id:'compare-alt',type:'compare',title:'Before and after',before:{...image(),alt:''},after:image(),beforeLabel:'Before',afterLabel:'After',caption:''}]));
 assert.ok(articleCompletion(missingAlt).issues.some(issue=>issue.label.includes('alt text')));
});

test('facts, countdown, author, hotspots and poll blocks validate and report unfinished state',()=>{
 const complete=makeArticle(section([
  {id:'facts-1',type:'facts',title:'Facts',items:[{label:'Date',value:'1 Nov'}]},
  {id:'countdown-1',type:'countdown',title:'Starts',target:'2026-12-01T18:00',note:'',endedText:'Started'},
  {id:'hotspots-1',type:'hotspots',title:'Map',image:image('map.webp'),points:[{id:'p1',x:20,y:30,label:'Point',text:'',href:''}]},
  {id:'poll-1',type:'poll',title:'Poll',question:'Which?',options:[{id:'o1',label:'A'},{id:'o2',label:'B'}]},
 ]));
 assert.equal(validPreviewArticle(complete),true);
 assert.equal(articleCompletion(complete).review,true);
 const broken=makeArticle(section([
  {id:'facts-empty',type:'facts',title:'Facts',items:[{label:'',value:''}]},
  {id:'countdown-empty',type:'countdown',title:'Starts',target:'not-a-date',note:'',endedText:''},
  {id:'hotspots-empty',type:'hotspots',title:'Map',image:null,points:[]},
  {id:'poll-empty',type:'poll',title:'Poll',question:'',options:[{id:'o1',label:''},{id:'o2',label:''}]},
 ]));
 const labels=articleCompletion(broken).issues.map(issue=>issue.label).join(' ');
 for(const phrase of ['quick facts','countdown','hotspots','poll question'])assert.ok(labels.includes(phrase),phrase);
 assert.equal(validPreviewArticle(makeArticle(section([{id:'poster-bad',type:'image',image:image(),placement:'above',presentation:'billboard'}]))),false);
 assert.equal(validPreviewArticle(makeArticle(section([{id:'poll-dup',type:'poll',title:'',question:'Q',options:[{id:'same',label:'A'},{id:'same',label:'B'}]}]))),false);
 assert.equal(validPreviewArticle(makeArticle(section([{id:'poster-ok',type:'image',image:image(),placement:'above',presentation:'poster',framing:{x:50,y:50,zoom:1}}]))),true);
});

test('reading time and last-updated fields validate and auto stamping respects a fixed date',()=>{
 const article=makeArticle(section([newBlock('text')]));
 assert.ok(articleCompletion({...article,readingMinutes:0}).issues.some(issue=>issue.key==='readingMinutes'));
 assert.ok(articleCompletion({...article,readingMinutes:121}).issues.some(issue=>issue.key==='readingMinutes'));
 assert.equal(articleCompletion({...article,readingMinutes:4}).issues.some(issue=>issue.key==='readingMinutes'),false);
 assert.ok(articleCompletion({...article,updatedAt:'not-a-date'}).issues.some(issue=>issue.key==='updatedAt'));
 const stamped=autoUpdateStamp({...article,updatedAtAuto:true},new Date('2026-11-01T00:00:00Z'));
 assert.equal(stamped.updatedAt,'2026-11-01T05:30');
 const fixed=autoUpdateStamp({...article,updatedAt:'2026-10-30T12:00',updatedAtAuto:false},new Date('2026-11-01T00:00:00Z'));
 assert.equal(fixed.updatedAt,'2026-10-30T12:00');
});







test('app cards preserve links and logo metadata across preview round trips',()=>{
 const block=allBlocks().find(block=>block.type==='resources');
 const draft=makeArticle(section([block]));
 const token=saveArticlePreview('app-links',draft);
 assert.deepEqual(readArticlePreview('app-links',token).sections[0].blocks[0],block);
 assert.equal(sectionImages(draft.sections[0])[0].src,'/article-media/app-logo.webp');
 assert.equal(articleCompletion(draft).review,true);
 for(const href of ['javascript:alert(1)','data:text/html,test','//example.com','https://user:password@example.com']){
  const invalid=structuredClone(draft);invalid.sections[0].blocks[0].items[0].href=href;
  assert.equal(validPreviewArticle(invalid),false,href);
 }
 const missing=structuredClone(draft);missing.sections[0].blocks[0].items[0].href='';
 assert.equal(validPreviewArticle(missing),true);
 assert.equal(articleCompletion(missing).review,false);
 const badLogo=structuredClone(draft);badLogo.sections[0].blocks[0].items[0].logo.src='javascript:alert(1)';
 assert.equal(validPreviewArticle(badLogo),false);
 const noAlt=structuredClone(draft);noAlt.sections[0].blocks[0].items[0].logo.alt='';
 assert.ok(articlePublishErrors(noAlt,true).some(issue=>issue.message.includes('alt')));
 const duplicate=structuredClone(draft);duplicate.sections[0].blocks[0].items.push(duplicate.sections[0].blocks[0].items[0]);
 assert.equal(validPreviewArticle(duplicate),false);
 const crowded=structuredClone(draft);crowded.sections[0].blocks[0].items=Array.from({length:9},(_,i)=>({...block.items[0],id:'app-'+i}));
 assert.equal(validPreviewArticle(crowded),false);
});
