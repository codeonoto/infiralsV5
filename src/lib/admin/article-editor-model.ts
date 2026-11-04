// Shared editor model for the Article Room. Reader-facing types live in src/lib/content.
export function articlePublicId(id:string){return id.startsWith("local:")?"ART-"+id.slice(6):id.startsWith("blog:")?"BLOG-"+id.slice(5):id;}
export type ArticleKind="blog"|"news"|"guide";
export type CoverFrame="banner"|"card"|"related";
export type ImageFraming={x:number;y:number;zoom:number};
export type EditorImage={src:string;alt:string;caption:string;credit:string;name?:string;frames?:Partial<Record<CoverFrame,ImageFraming>>;width?:number;height?:number;mobileSrc?:string|null};
export const coverFrames={banner:{label:"Article banner",ratio:192/47,note:"Fixed height · curved reading edge"},card:{label:"Listing card",ratio:16/9,note:"Landscape · article collections"},related:{label:"Related card",ratio:2.6,note:"Compact · reading sidebar"}} as const;
export function imageFraming(image:EditorImage|null,frame:CoverFrame):ImageFraming{
  const value=image?.frames?.[frame];
  const bounded=(n:number|undefined,min:number,max:number,fallback:number)=>Number.isFinite(n)?Math.max(min,Math.min(max,n!)):fallback;
  return {x:bounded(value?.x,0,100,50),y:bounded(value?.y,0,100,50),zoom:bounded(value?.zoom,1,3,1)};
}
export function setImageFraming(image:EditorImage,frame:CoverFrame,value:ImageFraming):EditorImage{
  const next={...image,frames:{...image.frames,[frame]:value}};
  return {...next,frames:{...next.frames,[frame]:imageFraming(next,frame)}};
}
export function framingStyle(image:EditorImage,frame:CoverFrame){
  const {x,y,zoom}=imageFraming(image,frame);
  return {objectPosition:`${x}% ${y}%`,transform:`scale(${zoom})`,transformOrigin:`${x}% ${y}%`};
}

/* ------------------------------------------------------------------ *
 * Section blocks                                                      *
 * A section is a titled heading plus an ordered list of content blocks. *
 * The legacy fields (text/image/codeBlocks/placement/imageWidth) stay *
 * accepted so drafts saved before this model keep opening and saving.  *
 * ------------------------------------------------------------------ */

export type EditorCodeBlock={id:string;caption:string;language:string;text:string};
export type CalloutTone="info"|"tip"|"warning"|"prediction"|"note";
export type GalleryLayout="grid-2"|"grid-3"|"mosaic"|"strip";
export type TeamLayout="grid"|"rows";
export type CtaVariant="primary"|"secondary";
export type EditorStat={label:string;value:string;note:string};
export type EditorTimelineItem={label:string;title:string;text:string};
export type EditorCtaLink={label:string;href:string;variant:CtaVariant};
export type EditorTeamItem={id:string;name:string;code:string;logo:string;href:string;players:string[]};
export type EditorResourceItem={id:string;name:string;description:string;logo:EditorImage|null;href:string;label:string};
export type EditorFaqItem={question:string;answer:string};

export type ImagePresentation="standard"|"poster";
export type EditorFact={label:string;value:string};
export type EditorHotspot={id:string;x:number;y:number;label:string;text:string;href:string};
export type EditorPollOption={id:string;label:string};

export type EditorBlock =
  |{id:string;type:"text";text:string}
  |{id:string;type:"image";image:EditorImage|null;placement:"above"|"below"|"left"|"right";width?:number;presentation?:ImagePresentation;framing?:ImageFraming}
  |{id:string;type:"gallery";layout:GalleryLayout;images:EditorImage[]}
  |{id:string;type:"slideshow";images:EditorImage[];autoplay:boolean;interval:number;showCaptions:boolean}
  |{id:string;type:"quote";text:string;attribution:string;role:string;sourceUrl:string}
  |{id:string;type:"callout";tone:CalloutTone;title:string;text:string}
  |{id:string;type:"table";caption:string;columns:string[];rows:string[][];highlightRows:number[]}
  |{id:string;type:"video";provider:"youtube";videoId:string;title:string;caption:string}
  |{id:string;type:"code";caption:string;language:string;text:string}
  |{id:string;type:"stats";title:string;items:EditorStat[]}
  |{id:string;type:"timeline";title:string;items:EditorTimelineItem[]}
  |{id:string;type:"cta";title:string;links:EditorCtaLink[]}
  |{id:string;type:"teams";title:string;layout:TeamLayout;showPlayers:boolean;items:EditorTeamItem[]}
  |{id:string;type:"resources";title:string;layout:TeamLayout;items:EditorResourceItem[]}
  |{id:string;type:"related";title:string;ids:string[]}
  |{id:string;type:"source";sourceId:string}
  |{id:string;type:"faq";title:string;items:EditorFaqItem[]}
  |{id:string;type:"compare";title:string;before:EditorImage|null;after:EditorImage|null;beforeLabel:string;afterLabel:string;caption:string}
  |{id:string;type:"checklist";title:string;items:string[]}
  |{id:string;type:"facts";title:string;items:EditorFact[]}
  |{id:string;type:"countdown";title:string;target:string;note:string;endedText:string}
  |{id:string;type:"hotspots";title:string;image:EditorImage|null;points:EditorHotspot[]}
  |{id:string;type:"poll";title:string;question:string;options:EditorPollOption[];expiresEnabled?:boolean;expiresAt?:string};

export const editorBlockTypes=["text","image","gallery","slideshow","quote","callout","table","video","code","stats","timeline","cta","teams","resources","related","source","faq","compare","checklist","facts","countdown","hotspots","poll"] as const;
export type EditorBlockType=typeof editorBlockTypes[number];
export const imagePresentations={standard:"Standard image",poster:"Poster · full width, uncropped"} as const;
export const calloutTones=["info","tip","warning","prediction","note"] as const;
export const galleryLayouts={ "grid-2":"Two columns","grid-3":"Three columns",mosaic:"Mosaic","strip":"Film strip"} as const;
export const teamLayouts={grid:"Cards","rows":"Rows"} as const;
/** Hard caps mirrored by the server validators and shown in the editor. */
export const blockLimits={
  blocksPerSection:40,
  textLength:100000,
  galleryImages:{min:2,max:10},
  slideshowImages:{min:2,max:12},
  slideshowInterval:{min:2000,max:15000,default:5000},
  quoteText:2000,
  quoteAttribution:200,
  calloutTitle:200,
  calloutText:5000,
  tableColumns:8,
  tableRows:100,
  tableCell:1000,
  tableCaption:500,
  statsItems:6,
  timelineItems:12,
  ctaLinks:5,
  teamItems:12,
  teamPlayers:12,
  resourceItems:8,
  resourceDescription:500,
  resourceLabel:60,
  relatedIds:6,
  codeBlocks:20,
  imageCaption:3000,
  imageCredit:2000,
  imageAlt:2000,
  faqItems:12,
  faqQuestion:300,
  faqAnswer:2000,
  checklistItems:15,
  checklistItem:300,
  compareLabel:80,
  factsItems:8,
  factLabel:120,
  factValue:160,
  countdownTitle:200,
  countdownTarget:30,
  countdownNote:300,
  countdownEnded:120,
  hotspots:20,
  hotspotLabel:80,
  hotspotText:500,
  hotspotsTitle:200,
  pollOptions:6,
  pollOption:120,
  pollQuestion:300,
  pollTitle:200,
  pollExpiry:30,
  readingMinutes:{min:1,max:120},
} as const;
export const codeLanguages=["text","powershell","bash","shell","javascript","typescript","json","yaml","html","css","sql","python","java","properties"] as const;
export const newBlockId=()=>crypto.randomUUID();
export function newBlock(type:EditorBlockType):EditorBlock{
  const id=newBlockId();
  switch(type){
    case "text":return {id,type,text:""};
    case "image":return {id,type,image:null,placement:"above",width:100};
    case "gallery":return {id,type,layout:"grid-2",images:[]};
    case "slideshow":return {id,type,images:[],autoplay:true,interval:blockLimits.slideshowInterval.default,showCaptions:true};
    case "quote":return {id,type,text:"",attribution:"",role:"",sourceUrl:""};
    case "callout":return {id,type,tone:"info",title:"",text:""};
    case "table":return {id,type,caption:"",columns:["Column 1","Column 2"],rows:[["",""]],highlightRows:[]};
    case "video":return {id,type,provider:"youtube",videoId:"",title:"",caption:""};
    case "code":return {id,type,caption:"",language:"text",text:""};
    case "stats":return {id,type,title:"",items:[{label:"",value:"",note:""}]};
    case "timeline":return {id,type,title:"",items:[{label:"",title:"",text:""}]};
    case "cta":return {id,type,title:"",links:[{label:"",href:"",variant:"primary"}]};
    case "teams":return {id,type,title:"",layout:"grid",showPlayers:true,items:[]};
    case "resources":return {id,type,title:"",layout:"rows",items:[{id:newBlockId(),name:"",description:"",logo:null,href:"",label:"Visit website"}]};
    case "related":return {id,type,title:"Read next",ids:[]};
    case "source":return {id,type,sourceId:""};
    case "faq":return {id,type,title:"Questions and answers",items:[{question:"",answer:""}]};
    case "compare":return {id,type,title:"Before and after",before:null,after:null,beforeLabel:"Before",afterLabel:"After",caption:""};
    case "checklist":return {id,type,title:"Key points",items:[""]};
    case "facts":return {id,type,title:"Quick facts",items:[{label:"",value:""}]};
    case "countdown":return {id,type,title:"Event countdown",target:"",note:"",endedText:"The event has started."};
    case "hotspots":return {id,type,title:"Annotated image",image:null,points:[]};
    case "poll":return {id,type,title:"Reader poll",question:"",options:[{id:newBlockId(),label:""},{id:newBlockId(),label:""}],expiresEnabled:false,expiresAt:""};
  }
}
/** YouTube id from a full URL or a bare 11-character id. */
export function videoIdFromInput(value:string){
  const match=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(value.trim());
  if(match)return match[1];
  return /^[A-Za-z0-9_-]{11}$/.test(value.trim())?value.trim():"";
}
/** Default alt text from an uploaded image's file name; the editor may overwrite it. */
export function altFromImageName(name:string,fallback="Article image"){
  const file=(name||"").split(/[\\/]/).pop()??"";
  const stem=file.replace(/\.[a-z0-9]{2,5}$/i,"").replace(/%20/gi," ").replace(/(?:^|[_+\-.]+)([a-z0-9])/gi," $1").replace(/\s+/g," ").trim();
  if(!stem)return fallback;
  return stem[0].toUpperCase()+stem.slice(1);
}

export type EditorSection={id:string;title:string;blocks?:EditorBlock[];text:string;image:EditorImage|null;imageWidth?:number;codeBlocks?:EditorCodeBlock[];placement:"left"|"right"|"above"|"below";children:EditorSection[]};
export type EditorSource={id:string;title:string;url:string;publisher:string};
export type EditorArticle={id:string;title:string;summary:string;kind:ArticleKind;topic:string;author:string;publishedAt:string;showPublishedTime?:boolean;coverageDate:string;coverageFollowsPublish?:boolean;banner:EditorImage|null;sections:EditorSection[];sources:EditorSource[];relatedIds:string[];accent:string;customAccent:boolean;readingMinutes?:number;updatedAt?:string;updatedAtAuto?:boolean};
export type EditorAuthor={id:string;sourceName:string;aliases?:string[];name:string;gamertag:string;title:string;bio:string;photo:EditorImage|null;accountId?:string;username?:string;accountRole?:string};
export const authorLabel=(author:EditorAuthor)=>author.gamertag?`${author.name} (${author.gamertag})`:author.name;
export function authorIdentityKeys(author:EditorAuthor){return Array.from(new Set([author.sourceName,authorLabel(author),...(author.aliases??[])].filter(Boolean).map(name=>name.trim().toLowerCase())));}
export function seedAuthor(label:string):EditorAuthor{const match=label.match(/^(.*?)\s*\(([^)]+)\)$/);return {id:`existing:${label}`,sourceName:label,name:match?.[1]??label,gamertag:match?.[2]??"",title:"",bio:"",photo:null};}
export type EditorTopic={id:string;label:string;kind:ArticleKind;accent:string};
export type EditorCatalog={authors:string[];media:EditorImage[];topics:EditorTopic[]};
export const articleKinds={blog:"Blog",news:"News",guide:"Guide"};
export function topicAccent(topic:string){
  const key=topic.toLowerCase();
  if(key==="valorant")return "#8d354e";
  if(["creator","creators"].includes(key))return "#315f85";
  if(["games","esports"].includes(key))return "#9d4935";
  if(key==="wellbeing"||key==="other")return "#72518d";
  if(key==="education")return "#956322";
  return "#255b56";
}
export function existingArticleAccent(id:string,topic:string){
  if(id.startsWith("N-ES-PMGO-S2-"))return "#922333";
  if(id==="N-GAME-MW4-LAUNCH-20261022")return "#786000";
  if(id==="N-GAME-PBZ-20261022")return "#365960";
  return topicAccent(topic);
}
export const newSection=():EditorSection=>({id:crypto.randomUUID(),title:"",blocks:[],text:"",image:null,placement:"above",children:[]});
/** An editable publication field, in IST. This never records a release action. */
export function istInput(iso:string){return new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,16);}
export function newEditorArticle(kind:ArticleKind="news"):EditorArticle{
  const publishedAt=istInput(new Date().toISOString());
  return {id:`local:${crypto.randomUUID()}`,title:"",summary:"",kind,topic:"",author:"",publishedAt,showPublishedTime:false,coverageDate:kind==="news"?publishedAt.slice(0,10):"",coverageFollowsPublish:true,banner:null,sections:[newSection()],sources:[],relatedIds:[],accent:topicAccent(""),customAccent:false,updatedAtAuto:true};
}
/** Keep coverage linked to the publication day until the editor chooses another date. */
export function patchEditorArticle(article:EditorArticle,fields:Partial<EditorArticle>):EditorArticle{
  const next={...article,...fields};
  const follows=fields.coverageFollowsPublish??article.coverageFollowsPublish??(!article.coverageDate||article.coverageDate===article.publishedAt.slice(0,10));
  const customCoverage=fields.coverageDate!==undefined&&fields.coverageFollowsPublish===undefined&&fields.coverageDate!==next.publishedAt.slice(0,10);
  next.coverageFollowsPublish=customCoverage?false:follows;
  if(next.kind==="news"&&next.coverageFollowsPublish)next.coverageDate=next.publishedAt.slice(0,10);
  return next;
}
export function sameEditorArticle(a:EditorArticle,b:EditorArticle){
  const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>[key,canonical(value)])):value;
  return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
}
/** Ordered content blocks for a section; legacy drafts keep rendering and saving. */
export function sectionBlocks(section:EditorSection):EditorBlock[]{
  const legacy:EditorBlock[]=[];
  if(section.image)legacy.push({id:`legacy-image-${section.id}`,type:"image",image:section.image,placement:section.placement,width:section.imageWidth??100});
  if(section.text.trim())legacy.push({id:`legacy-text-${section.id}`,type:"text",text:section.text});
  for(const block of section.codeBlocks??[])if(block.text.trim())legacy.push({id:block.id,type:"code",caption:block.caption,language:block.language,text:block.text});
  return Array.isArray(section.blocks)&&(section.blocks.length>0||legacy.length===0)?section.blocks:legacy;
}
/** Ensure every section exposes blocks (called when opening a draft in the editor). */
export function normalizeEditorArticle(article:EditorArticle):EditorArticle{
  const normalize=(rows:EditorSection[]):EditorSection[]=>rows.map(row=>({...row,blocks:Array.isArray(row.blocks)?row.blocks:sectionBlocks(row),children:normalize(row.children)}));
  return {...article,updatedAtAuto:article.updatedAtAuto??true,sections:normalize(article.sections)};
}
export function sectionHasContent(section:EditorSection){return sectionBlocks(section).length>0||section.children.length>0;}
export function sectionImages(section:EditorSection):EditorImage[]{
  const images:EditorImage[]=[];
  for(const block of sectionBlocks(section)){
    if(block.type==="image"&&block.image)images.push(block.image);
    else if(block.type==="gallery"||block.type==="slideshow")images.push(...block.images);
    else if(block.type==="compare"){if(block.before)images.push(block.before);if(block.after)images.push(block.after);}
    else if(block.type==="hotspots"&&block.image)images.push(block.image);
    else if(block.type==="resources")images.push(...block.items.flatMap(item=>item.logo?[item.logo]:[]));
  }
  for(const child of section.children)images.push(...sectionImages(child));
  return images;
}
export function articleImages(article:EditorArticle):EditorImage[]{
  return [...(article.banner?[article.banner]:[]),...article.sections.flatMap(sectionImages)];
}
export function relatedBlockIds(rows:EditorSection[]):string[]{
  return rows.flatMap(row=>[...sectionBlocks(row).flatMap(block=>block.type==="related"?block.ids:[]),...relatedBlockIds(row.children)]);
}
/** A block that exists but cannot render anything useful; reported by Review/Publish. */
export function incompleteBlockIssue(block:EditorBlock,sectionName:string):string|null{
  switch(block.type){
    case "text":return block.text.trim()?null:`Add text to the text block in “${sectionName}”.`;
    case "image":{
      if(!block.image)return `Choose an image for the image block in “${sectionName}”.`;
      return block.image.alt.trim()?null:`Add alt text to the image block in “${sectionName}”.`;
    }
    case "gallery":return block.images.length>=blockLimits.galleryImages.min?null:`Add at least ${blockLimits.galleryImages.min} images to the gallery in “${sectionName}”.`;
    case "slideshow":return block.images.length>=blockLimits.slideshowImages.min?null:`Add at least ${blockLimits.slideshowImages.min} images to the slideshow in “${sectionName}”.`;
    case "quote":return block.text.trim()?null:`Write the quote in “${sectionName}”.`;
    case "callout":return block.title.trim()||block.text.trim()?null:`Add a title or text to the callout in “${sectionName}”.`;
    case "table":return block.columns.length&&block.rows.length?null:`Add rows to the table in “${sectionName}”.`;
    case "video":{
      if(!block.videoId)return `Add a YouTube video to the video block in “${sectionName}”.`;
      return block.title.trim()?null:`Add a title for the video in “${sectionName}”.`;
    }
    case "code":return block.text.trim()?null:`Add code to the code block in “${sectionName}”.`;
    case "stats":return block.items.length&&block.items.every(item=>item.label.trim()&&item.value.trim())?null:`Complete every figure in the stats block in “${sectionName}”.`;
    case "timeline":return block.items.length&&block.items.every(item=>item.title.trim()&&item.text.trim())?null:`Complete every event in the timeline block in “${sectionName}”.`;
    case "cta":return block.links.length&&block.links.every(link=>link.label.trim()&&link.href.trim())?null:`Complete every button in the “${sectionName}” CTA block.`;
    case "teams":{
      if(!block.items.length)return `Add at least one esports team to the teams block in “${sectionName}”.`;
      return block.items.every(item=>item.name.trim())?null:`Add a name to every team row in “${sectionName}”.`;
    }
    case "resources":{
      if(!block.items.length)return `Add an app or website to the block in “${sectionName}”.`;
      return block.items.every(item=>item.name.trim()&&item.href.trim()&&item.label.trim())?null:`Add a name, URL and button text to every app or website in “${sectionName}”.`;
    }
    case "related":{
      if(!block.ids.length)return `Choose related articles for the related block in “${sectionName}”.`;
      return block.title.trim()?null:`Add a title for the related block in “${sectionName}”.`;
    }
    case "source":return block.sourceId?null:`Choose a source for the source block in “${sectionName}”.`;
    case "faq":return block.items.length&&block.items.every(item=>item.question.trim()&&item.answer.trim())?null:`Complete every question and answer in the FAQ block in “${sectionName}”.`;
    case "compare":{
      if(!block.before||!block.after)return `Choose a before image and an after image for the comparison block in “${sectionName}”.`;
      return block.before.alt.trim()&&block.after.alt.trim()?null:`Add alt text to both comparison images in “${sectionName}”.`;
    }
    case "checklist":return block.items.length&&block.items.every(item=>item.trim())?null:`Complete every point in the checklist block in “${sectionName}”.`;
    case "facts":return block.items.length&&block.items.every(item=>item.label.trim()&&item.value.trim())?null:`Complete every row in the quick facts block in “${sectionName}”.`;
    case "countdown":return block.target&&Number.isFinite(Date.parse(block.target))?null:`Choose a valid countdown date and time in “${sectionName}”.`;
    case "hotspots":{
      if(!block.image)return `Choose an image for the hotspots block in “${sectionName}”.`;
      return block.points.length&&block.points.every(point=>point.label.trim())?null:`Add at least one labelled point to the hotspots image in “${sectionName}”.`;
    }
    case "poll":{
      if(!block.question.trim()||block.options.filter(item=>item.label.trim()).length<2)return `Write the poll question and at least two options in “${sectionName}”.`;
      if(block.expiresEnabled&&(!block.expiresAt||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(block.expiresAt)||!Number.isFinite(Date.parse(block.expiresAt+"+05:30"))))return `Choose a valid poll expiry date and time in “${sectionName}”, or turn expiry off.`;
      return null;
    }
  }
}

export type CompletionTab="details"|"cover"|"sections"|"sources"|"related"|"publish";
export type CompletionIssue={key:string;tab:CompletionTab;label:string;sectionId?:string};
export function validSource(source:EditorSource){
  try{const url=new URL(source.url);return !!source.title.trim()&&["https:","http:"].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}
}
/** Auto timestamp helper: the editor calls this after a content edit unless the owner fixed a custom date. */
export function autoUpdateStamp(article:EditorArticle,now=new Date()):EditorArticle{
  if(article.updatedAtAuto===false)return article;
  return {...article,updatedAt:istInput(now.toISOString())};
}
/** Every reason the Review step can still be incomplete, in tab order. */
export function articleReviewIssues(article:EditorArticle){
  const issues:CompletionIssue[]=[];
  if(!article.title.trim())issues.push({key:"title",tab:"details",label:"Add an article title."});
  if(!article.summary.trim())issues.push({key:"summary",tab:"details",label:"Add a summary readers see before the article."});
  if(!article.author.trim())issues.push({key:"author",tab:"details",label:"Choose an author."});
  if(!article.topic.trim())issues.push({key:"topic",tab:"details",label:"Choose a topic."});
  if(!Number.isFinite(Date.parse(article.publishedAt)))issues.push({key:"publishedAt",tab:"details",label:"Choose a valid publication date and time."});
  if(article.readingMinutes!==undefined&&(!Number.isInteger(article.readingMinutes)||article.readingMinutes<blockLimits.readingMinutes.min||article.readingMinutes>blockLimits.readingMinutes.max))issues.push({key:"readingMinutes",tab:"details",label:`Choose a reading time between ${blockLimits.readingMinutes.min} and ${blockLimits.readingMinutes.max} minutes, or leave it automatic.`});
  if(article.updatedAt){const stamp=Date.parse(article.updatedAt+"+05:30");if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(article.updatedAt)||!Number.isFinite(stamp)||new Date(stamp+330*60000).toISOString().slice(0,16)!==article.updatedAt)issues.push({key:"updatedAt",tab:"details",label:"Choose a valid last-updated date and time, or switch it back to automatic."});}
  if(article.kind==="news"&&!/^\d{4}-\d{2}-\d{2}$/.test(article.coverageDate))issues.push({key:"coverageDate",tab:"details",label:"Choose a valid coverage date."});
  if(!article.banner?.src)issues.push({key:"banner",tab:"cover",label:"Add a cover image."});
  else if(!article.banner.alt.trim())issues.push({key:"bannerAlt",tab:"cover",label:"Add cover image alt text."});
  if(!article.sections.length)issues.push({key:"sections",tab:"sections",label:"Add at least one section."});
  const walk=(rows:EditorSection[],path:string)=>{for(const row of rows){
    const name=row.title.trim()||`Section ${path}`;
    if(!row.title.trim())issues.push({key:`section-title-${row.id}`,tab:"sections",label:"Add a title for every section.",sectionId:row.id});
    if(!sectionHasContent(row))issues.push({key:`section-empty-${row.id}`,tab:"sections",label:`Add content to “${name}”.`,sectionId:row.id});
    if(sectionImages(row).some(image=>!image.alt.trim()))issues.push({key:`section-image-alt-${row.id}`,tab:"sections",label:`Add alt text to every image in “${name}”.`,sectionId:row.id});
    for(const block of sectionBlocks(row)){
      let problem=incompleteBlockIssue(block,name);
      if(block.type==="source"&&block.sourceId&&!article.sources.some(source=>source.id===block.sourceId))problem=`Choose a saved source for the source block in “${name}”.`;
      if(problem)issues.push({key:`block-${row.id}-${block.id}`,tab:"sections",label:problem,sectionId:row.id});
    }
    walk(row.children,`${path}.${row.children.indexOf(row)+2}`);
  }};
  if(article.sections.length)walk(article.sections,"1");
  if(!article.sources.length)issues.push({key:"sources",tab:"sources",label:"Add at least one source."});
  article.sources.forEach((source,index)=>{if(!validSource(source))issues.push({key:`source-${source.id}`,tab:"sources",label:`Fix source ${index+1}: add a title and a complete http(s) URL.`});});
  if(!article.relatedIds.length)issues.push({key:"related",tab:"related",label:"Choose at least one related article."});
  if(article.relatedIds.length>3)issues.push({key:"related-count",tab:"related",label:"Choose at most three related articles."});
  if(new Set(article.relatedIds).size!==article.relatedIds.length)issues.push({key:"related-duplicate",tab:"related",label:"Remove duplicate related articles."});
  if(article.relatedIds.includes(article.id))issues.push({key:"related-self",tab:"related",label:"Remove this article from its own related list."});
  return issues;
}
export function articleCompletion(article:EditorArticle,publishedArticle?:EditorArticle){
  const issues=articleReviewIssues(article);
  const has=(tab:CompletionTab)=>!issues.some(issue=>issue.tab===tab);
  const details=has("details"),cover=has("cover"),sections=has("sections"),sources=has("sources"),related=has("related");
  const review=issues.length===0;
  const published=!!publishedArticle&&sameEditorArticle(article,publishedArticle);
  const count=[details,cover,sections,review,published].filter(Boolean).length;
  return {details,cover,sections,sources,related,review,published,issues,reviewIssues:issues,count,percent:count*20};
}
export function updateSection(rows:EditorSection[],id:string,update:(row:EditorSection)=>EditorSection):EditorSection[]{return rows.map(row=>row.id===id?update(row):{...row,children:updateSection(row.children,id,update)});}
export function removeSection(rows:EditorSection[],id:string):EditorSection[]{return rows.filter(row=>row.id!==id).map(row=>({...row,children:removeSection(row.children,id)}));}
/** Reorder only siblings, keeping subsections attached to their parent. */
export function moveSection(rows:EditorSection[],id:string,direction:number):EditorSection[]{
  const index=rows.findIndex(row=>row.id===id);
  if(index<0)return rows.map(row=>({...row,children:moveSection(row.children,id,direction)}));
  const next=index+direction;if(next<0||next>=rows.length)return rows;
  const result=[...rows];[result[index],result[next]]=[result[next],result[index]];return result;
}
export function reorderSection(rows:EditorSection[],from:string,to:string):EditorSection[]{
  const start=rows.findIndex(row=>row.id===from),end=rows.findIndex(row=>row.id===to);
  if(start<0||end<0)return rows.map(row=>({...row,children:reorderSection(row.children,from,to)}));
  const result=[...rows],removed=result.splice(start,1)[0];result.splice(end,0,removed);return result;
}
/** Sibling-only block reordering inside one section. */
export function updateBlocks(article:EditorArticle,sectionId:string,update:(blocks:EditorBlock[])=>EditorBlock[]):EditorArticle{
  return {...article,sections:updateSection(article.sections,sectionId,row=>({...row,blocks:update(row.blocks??sectionBlocks(row))}))};
}
export function moveBlock(blocks:EditorBlock[],id:string,direction:number):EditorBlock[]{
  const index=blocks.findIndex(block=>block.id===id);if(index<0)return blocks;
  const next=index+direction;if(next<0||next>=blocks.length)return blocks;
  const result=[...blocks];[result[index],result[next]]=[result[next],result[index]];return result;
}

export function resourceLogoStyle(image:EditorImage){
  const {x,y,zoom}=imageFraming(image,"card");
  return {transform:`translate(${50-x}%, ${50-y}%) scale(${zoom})`,transformOrigin:"center"};
}
