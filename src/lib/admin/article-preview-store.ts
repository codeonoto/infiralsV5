import {randomBytes} from "node:crypto";
import {blockLimits,calloutTones,type EditorArticle,type EditorBlock,type EditorImage,type EditorSection} from "./article-editor-model";

type Snapshot={actor:string;expires:number;article:EditorArticle;bytes:number};
const storeKey=Symbol.for("infirals.private-article-previews.v1");
const globalStore=globalThis as typeof globalThis&{[storeKey]?:Map<string,Snapshot>};
const snapshots=globalStore[storeKey]??=new Map<string,Snapshot>();
const text=(value:unknown,max:number)=>typeof value==="string"&&value.length<=max;
const imageSource=/^(\/(?!\/)|https:\/\/|data:image\/(png|jpeg|webp|avif);base64,)/;
const webUrl=(value:string)=>{try{const url=new URL(value);return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}};
const internalHref=(value:string)=>/^\/(?!\/)[^\s]*$/.test(value);
/** CTA/citation links may be site-internal paths or complete http(s) URLs. */
export const validEditorHref=(value:string)=>internalHref(value)||webUrl(value);
const dimension=(value:unknown)=>value===undefined||(typeof value==="number"&&Number.isFinite(value)&&value>0&&value<=40000);
export function validImage(value:unknown):value is EditorImage|null{
  if(value===null)return true;
  if(!value||typeof value!=="object")return false;
  const image=value as EditorImage;
  return text(image.src,14*1024*1024)&&imageSource.test(image.src)
    &&(image.mobileSrc===undefined||image.mobileSrc===null||(text(image.mobileSrc,14*1024*1024)&&imageSource.test(image.mobileSrc)))
    &&text(image.alt,blockLimits.imageAlt)&&text(image.caption,blockLimits.imageCaption)&&text(image.credit,blockLimits.imageCredit)
    &&(image.name===undefined||text(image.name,300))
    &&dimension(image.width)&&dimension(image.height)
    &&(!image.frames||Object.entries(image.frames).every(([key,frame])=>["banner","card","related"].includes(key)&&!!frame&&[frame.x,frame.y,frame.zoom].every(Number.isFinite)&&frame.x>=0&&frame.x<=100&&frame.y>=0&&frame.y<=100&&frame.zoom>=1&&frame.zoom<=3));
}
export function validEditorBlock(value:unknown):value is EditorBlock{
  if(!value||typeof value!=="object")return false;
  const block=value as EditorBlock;
  if(!text(block.id,150)||!block.id)return false;
  switch(block.type){
    case "text":return text(block.text,blockLimits.textLength);
    case "image":return (block.image===null||validImage(block.image))&&["above","below","left","right"].includes(block.placement)&&(block.width===undefined||(Number.isFinite(block.width)&&block.width>=25&&block.width<=100))&&(block.presentation===undefined||["standard","poster"].includes(block.presentation))&&(block.framing===undefined||(!!block.framing&&[block.framing.x,block.framing.y,block.framing.zoom].every(Number.isFinite)&&block.framing.x>=0&&block.framing.x<=100&&block.framing.y>=0&&block.framing.y<=100&&block.framing.zoom>=1&&block.framing.zoom<=3));
    case "gallery":return ["grid-2","grid-3","mosaic","strip"].includes(block.layout)&&Array.isArray(block.images)&&block.images.length<=blockLimits.galleryImages.max&&block.images.every(validImage);
    case "slideshow":return Array.isArray(block.images)&&block.images.length<=blockLimits.slideshowImages.max&&block.images.every(validImage)&&typeof block.autoplay==="boolean"&&Number.isFinite(block.interval)&&block.interval>=blockLimits.slideshowInterval.min&&block.interval<=blockLimits.slideshowInterval.max&&typeof block.showCaptions==="boolean";
    case "quote":return text(block.text,blockLimits.quoteText)&&text(block.attribution,blockLimits.quoteAttribution)&&text(block.role,blockLimits.quoteAttribution)&&(block.sourceUrl===""||(text(block.sourceUrl,3000)&&validEditorHref(block.sourceUrl)));
    case "callout":return (calloutTones as readonly string[]).includes(block.tone)&&text(block.title,blockLimits.calloutTitle)&&text(block.text,blockLimits.calloutText);
    case "table":return text(block.caption,blockLimits.tableCaption)&&Array.isArray(block.columns)&&block.columns.length>=1&&block.columns.length<=blockLimits.tableColumns&&block.columns.every(cell=>text(cell,blockLimits.tableCell))&&Array.isArray(block.rows)&&block.rows.length<=blockLimits.tableRows&&block.rows.every(row=>Array.isArray(row)&&row.length===block.columns.length&&row.every(cell=>text(cell,blockLimits.tableCell)))&&Array.isArray(block.highlightRows)&&block.highlightRows.every(index=>Number.isInteger(index)&&index>=0&&index<block.rows.length);
    case "video":return block.provider==="youtube"&&(block.videoId===""||/^[A-Za-z0-9_-]{11}$/.test(block.videoId))&&text(block.title,300)&&text(block.caption,1000);
    case "code":return text(block.caption,3000)&&text(block.language,100)&&text(block.text,200000);
    case "stats":return text(block.title,200)&&Array.isArray(block.items)&&block.items.length>=1&&block.items.length<=blockLimits.statsItems&&block.items.every(item=>item&&text(item.label,120)&&text(item.value,120)&&text(item.note,300));
    case "timeline":return text(block.title,200)&&Array.isArray(block.items)&&block.items.length>=1&&block.items.length<=blockLimits.timelineItems&&block.items.every(item=>item&&text(item.label,40)&&text(item.title,200)&&text(item.text,1000));
    case "cta":return text(block.title,200)&&Array.isArray(block.links)&&block.links.length>=1&&block.links.length<=blockLimits.ctaLinks&&block.links.every(link=>link&&text(link.label,120)&&["primary","secondary"].includes(link.variant)&&(link.href===""||(text(link.href,3000)&&validEditorHref(link.href))));
    case "teams":return text(block.title,200)&&["grid","rows"].includes(block.layout)&&typeof block.showPlayers==="boolean"&&Array.isArray(block.items)&&block.items.length<=blockLimits.teamItems&&block.items.every(team=>team&&text(team.id,200)&&text(team.name,200)&&text(team.code,20)&&(team.logo===""||(text(team.logo,14*1024*1024)&&imageSource.test(team.logo)))&&(team.href===""||(text(team.href,3000)&&validEditorHref(team.href)))&&Array.isArray(team.players)&&team.players.length<=blockLimits.teamPlayers&&team.players.every(name=>text(name,120)));
    case "resources":return text(block.title,200)&&["grid","rows"].includes(block.layout)&&Array.isArray(block.items)&&block.items.length<=blockLimits.resourceItems&&new Set(block.items.map(item=>item?.id)).size===block.items.length&&block.items.every(item=>item&&text(item.id,150)&&!!item.id&&text(item.name,200)&&text(item.description,blockLimits.resourceDescription)&&validImage(item.logo)&&text(item.label,blockLimits.resourceLabel)&&(item.href===""||(text(item.href,3000)&&validEditorHref(item.href))));
    case "related":return text(block.title,200)&&Array.isArray(block.ids)&&block.ids.length<=blockLimits.relatedIds&&new Set(block.ids).size===block.ids.length&&block.ids.every(id=>text(id,150));
    case "source":return text(block.sourceId,150);
    case "faq":return text(block.title,200)&&Array.isArray(block.items)&&block.items.length>=1&&block.items.length<=blockLimits.faqItems&&block.items.every(item=>item&&text(item.question,blockLimits.faqQuestion)&&text(item.answer,blockLimits.faqAnswer));
    case "compare":return text(block.title,200)&&(block.before===null||validImage(block.before))&&(block.after===null||validImage(block.after))&&text(block.beforeLabel,blockLimits.compareLabel)&&text(block.afterLabel,blockLimits.compareLabel)&&text(block.caption,blockLimits.imageCaption);
    case "checklist":return text(block.title,200)&&Array.isArray(block.items)&&block.items.length>=1&&block.items.length<=blockLimits.checklistItems&&block.items.every(item=>text(item,blockLimits.checklistItem));
    case "facts":return text(block.title,blockLimits.countdownTitle)&&Array.isArray(block.items)&&block.items.length>=1&&block.items.length<=blockLimits.factsItems&&block.items.every(item=>item&&text(item.label,blockLimits.factLabel)&&text(item.value,blockLimits.factValue));
    case "countdown":return text(block.title,blockLimits.countdownTitle)&&text(block.target,blockLimits.countdownTarget)&&text(block.note,blockLimits.countdownNote)&&text(block.endedText,blockLimits.countdownEnded);
    case "hotspots":return text(block.title,blockLimits.hotspotsTitle)&&(block.image===null||validImage(block.image))&&Array.isArray(block.points)&&block.points.length<=blockLimits.hotspots&&block.points.every(point=>point&&text(point.id,150)&&Number.isFinite(point.x)&&point.x>=0&&point.x<=100&&Number.isFinite(point.y)&&point.y>=0&&point.y<=100&&text(point.label,blockLimits.hotspotLabel)&&text(point.text,blockLimits.hotspotText)&&(point.href===""||(text(point.href,3000)&&validEditorHref(point.href))));
    case "poll":return text(block.title,blockLimits.pollTitle)&&text(block.question,blockLimits.pollQuestion)&&Array.isArray(block.options)&&block.options.length>=2&&block.options.length<=blockLimits.pollOptions&&new Set(block.options.map(option=>option.id)).size===block.options.length&&block.options.every(option=>option&&text(option.id,150)&&text(option.label,blockLimits.pollOption));
    default:return false;
  }
}
export function validBlocks(value:unknown):value is EditorBlock[]{
  return Array.isArray(value)&&value.length<=blockLimits.blocksPerSection&&value.every(validEditorBlock);
}
export function validPreviewArticle(value:unknown):value is EditorArticle{
  if(!value||typeof value!=="object")return false;
  const article=value as EditorArticle;
  let count=0;
  const blockIds=new Set<string>(),sectionIds=new Set<string>();
  function sections(rows:EditorSection[],depth=0):boolean{return Array.isArray(rows)&&(depth<=3||rows.length===0)&&rows.every(row=>{
    if(++count>80||!row||!text(row.id,150)||sectionIds.has(row.id))return false;
    sectionIds.add(row.id);
    if(row.blocks!==undefined){
      if(!validBlocks(row.blocks))return false;
      for(const block of row.blocks){if(blockIds.has(block.id))return false;blockIds.add(block.id);}
    }
    return text(row.title,500)&&text(row.text,200000)&&["left","right","above","below"].includes(row.placement)&&validImage(row.image)&&(row.imageWidth===undefined||(Number.isFinite(row.imageWidth)&&row.imageWidth>=25&&row.imageWidth<=100))&&(row.codeBlocks===undefined||(Array.isArray(row.codeBlocks)&&row.codeBlocks.length<=20&&row.codeBlocks.every(block=>block&&text(block.id,150)&&text(block.caption,3000)&&text(block.language,100)&&text(block.text,200000))))&&sections(row.children,depth+1);
  });}
  return text(article.id,150)&&text(article.title,500)&&text(article.summary,5000)&&text(article.author,500)&&text(article.topic,100)&&["blog","news","guide"].includes(article.kind)&&text(article.publishedAt,30)&&text(article.coverageDate,15)&&(article.showPublishedTime===undefined||typeof article.showPublishedTime==="boolean")&&(article.coverageFollowsPublish===undefined||typeof article.coverageFollowsPublish==="boolean")&&/^#[\da-f]{6}$/i.test(article.accent)&&typeof article.customAccent==="boolean"&&validImage(article.banner)&&(article.readingMinutes===undefined||(Number.isInteger(article.readingMinutes)&&article.readingMinutes>=1&&article.readingMinutes<=120))&&(article.updatedAt===undefined||text(article.updatedAt,30))&&(article.updatedAtAuto===undefined||typeof article.updatedAtAuto==="boolean")&&sections(article.sections)&&Array.isArray(article.sources)&&article.sources.length<=40&&article.sources.every(row=>row&&text(row.id,150)&&text(row.title,1000)&&text(row.url,3000)&&text(row.publisher,500))&&Array.isArray(article.relatedIds)&&article.relatedIds.length<=3&&article.relatedIds.every(id=>text(id,150));
}
/** Drafts may be incomplete; a reader preview must never invent dates or dead source links. */
export function articlePreviewErrors(article:EditorArticle){
  const errors:string[]=[];
  const stamp=Date.parse(article.publishedAt+"+05:30");
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(article.publishedAt)||!Number.isFinite(stamp)||new Date(stamp+330*60000).toISOString().slice(0,16)!==article.publishedAt)errors.push("Choose a valid publication date and time.");
  if(article.sources.some(source=>{try{const url=new URL(source.url);return !["https:","http:"].includes(url.protocol)||!!url.username||!!url.password;}catch{return true;}}))errors.push("Use a complete http or https URL for each source.");
  return errors;
}
export function saveArticlePreview(actor:string,article:EditorArticle,now=Date.now()){
  for(const [token,row] of snapshots)if(row.expires<=now)snapshots.delete(token);
  const own=[...snapshots].filter(([,row])=>row.actor===actor);
  while(own.length>=3){const oldest=own.shift();if(oldest)snapshots.delete(oldest[0]);}
  const bytes=Buffer.byteLength(JSON.stringify(article));
  if(bytes>15*1024*1024)throw Error("PREVIEW_TOO_LARGE");
  let used=[...snapshots.values()].reduce((sum,row)=>sum+(row.bytes??0),0);
  while(snapshots.size&&(snapshots.size>=12||used+bytes>45*1024*1024)){const oldest=snapshots.keys().next().value!;used-=snapshots.get(oldest)?.bytes??0;snapshots.delete(oldest);}
  const token=randomBytes(24).toString("base64url");
  snapshots.set(token,{actor,article:structuredClone(article),expires:now+30*60000,bytes});
  return token;
}
export function readArticlePreview(actor:string,token:string,now=Date.now()):EditorArticle|null{
  const row=snapshots.get(token);
  if(row&&row.expires<=now){snapshots.delete(token);return null;}
  return row?.actor===actor?structuredClone(row.article):null;
}
