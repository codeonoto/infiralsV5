export function articlePublicId(id:string){return id.startsWith("local:")?"ART-"+id.slice(6):id.startsWith("blog:")?"BLOG-"+id.slice(5):id;}
export type ArticleKind="blog"|"news"|"guide";
export type CoverFrame="banner"|"card"|"related";
export type ImageFraming={x:number;y:number;zoom:number};
export type EditorImage={src:string;alt:string;caption:string;credit:string;frames?:Partial<Record<CoverFrame,ImageFraming>>};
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
export type EditorCodeBlock={id:string;caption:string;language:string;text:string};
export type EditorSection={id:string;title:string;text:string;image:EditorImage|null;imageWidth?:number;codeBlocks?:EditorCodeBlock[];placement:"left"|"right"|"above"|"below";children:EditorSection[]};
export type EditorSource={id:string;title:string;url:string;publisher:string};
export type EditorArticle={id:string;title:string;summary:string;kind:ArticleKind;topic:string;author:string;publishedAt:string;showPublishedTime?:boolean;coverageDate:string;coverageFollowsPublish?:boolean;banner:EditorImage|null;sections:EditorSection[];sources:EditorSource[];relatedIds:string[];accent:string;customAccent:boolean};
export type EditorAuthor={id:string;sourceName:string;aliases?:string[];name:string;gamertag:string;title:string;bio:string;photo:EditorImage|null};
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
export const newSection=():EditorSection=>({id:crypto.randomUUID(),title:"",text:"",image:null,placement:"above",children:[]});
/** An editable publication field, in IST. This never records a release action. */
export function istInput(iso:string){return new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,16);}
export function newEditorArticle(kind:ArticleKind="news"):EditorArticle{
  const publishedAt=istInput(new Date().toISOString());
  return {id:`local:${crypto.randomUUID()}`,title:"",summary:"",kind,topic:"",author:"",publishedAt,showPublishedTime:false,coverageDate:kind==="news"?publishedAt.slice(0,10):"",coverageFollowsPublish:true,banner:null,sections:[newSection()],sources:[],relatedIds:[],accent:topicAccent(""),customAccent:false};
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
export function articleCompletion(article:EditorArticle,publishedArticle?:EditorArticle){
  const sectionsReady=(rows:EditorSection[]):boolean=>rows.length>0&&rows.every(row=>!!row.title.trim()&&(!!row.text.trim()||!!row.image?.src||!!row.codeBlocks?.some(block=>block.text.trim())||row.children.length>0)&&(!row.children.length||sectionsReady(row.children)));
  const details=!!article.title.trim()&&!!article.summary.trim()&&!!article.author&&!!article.topic&&Number.isFinite(Date.parse(article.publishedAt));
  const cover=!!article.banner?.src;
  const validSource=(source:EditorArticle["sources"][number])=>{try{const url=new URL(source.url);return !!source.title.trim()&&["https:","http:"].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}};
  const sections=sectionsReady(article.sections),review=details&&cover&&sections&&!!article.banner?.alt.trim()&&article.sources.every(validSource)&&article.relatedIds.length<=3&&new Set(article.relatedIds).size===article.relatedIds.length&&!article.relatedIds.includes(article.id);
  const published=!!publishedArticle&&sameEditorArticle(article,publishedArticle);
  const count=[details,cover,sections,review,published].filter(Boolean).length;
  return {details,cover,sections,review,published,count,percent:count*20};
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
