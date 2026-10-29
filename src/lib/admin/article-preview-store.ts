import {randomBytes} from "node:crypto";
import type {EditorArticle,EditorImage,EditorSection} from "./article-editor-model";

type Snapshot={actor:string;expires:number;article:EditorArticle;bytes:number};
const storeKey=Symbol.for("infirals.private-article-previews.v1");
const globalStore=globalThis as typeof globalThis&{[storeKey]?:Map<string,Snapshot>};
const snapshots=globalStore[storeKey]??=new Map<string,Snapshot>();
const text=(value:unknown,max:number)=>typeof value==="string"&&value.length<=max;
export function validImage(value:unknown):value is EditorImage|null{
  if(value===null)return true;
  if(!value||typeof value!=="object")return false;
  const image=value as EditorImage;
  return text(image.src,14*1024*1024)&&(/^(\/(?!\/)|https:\/\/|data:image\/(png|jpeg|webp|avif);base64,)/.test(image.src))&&text(image.alt,2000)&&text(image.caption,3000)&&text(image.credit,2000)&&(!image.frames||Object.entries(image.frames).every(([key,frame])=>["banner","card","related"].includes(key)&&frame&&[frame.x,frame.y,frame.zoom].every(Number.isFinite)&&frame.x>=0&&frame.x<=100&&frame.y>=0&&frame.y<=100&&frame.zoom>=1&&frame.zoom<=3));
}
export function validPreviewArticle(value:unknown):value is EditorArticle{
  if(!value||typeof value!=="object")return false;
  const article=value as EditorArticle;
  let count=0;
  function sections(rows:EditorSection[],depth=0):boolean{return Array.isArray(rows)&&(depth<=3||rows.length===0)&&rows.every(row=>++count<=80&&row&&text(row.id,150)&&text(row.title,500)&&text(row.text,200000)&&["left","right","above","below"].includes(row.placement)&&validImage(row.image)&&(row.imageWidth===undefined||(Number.isFinite(row.imageWidth)&&row.imageWidth>=25&&row.imageWidth<=100))&&(row.codeBlocks===undefined||(Array.isArray(row.codeBlocks)&&row.codeBlocks.length<=20&&row.codeBlocks.every(block=>block&&text(block.id,150)&&text(block.caption,3000)&&text(block.language,100)&&text(block.text,200000))))&&sections(row.children,depth+1));}
  return text(article.id,150)&&text(article.title,500)&&text(article.summary,5000)&&text(article.author,500)&&text(article.topic,100)&&["blog","news","guide"].includes(article.kind)&&text(article.publishedAt,30)&&text(article.coverageDate,15)&&(article.showPublishedTime===undefined||typeof article.showPublishedTime==="boolean")&&(article.coverageFollowsPublish===undefined||typeof article.coverageFollowsPublish==="boolean")&&/^#[\da-f]{6}$/i.test(article.accent)&&typeof article.customAccent==="boolean"&&validImage(article.banner)&&sections(article.sections)&&Array.isArray(article.sources)&&article.sources.length<=40&&article.sources.every(row=>row&&text(row.id,150)&&text(row.title,1000)&&text(row.url,3000)&&text(row.publisher,500))&&Array.isArray(article.relatedIds)&&article.relatedIds.length<=3&&article.relatedIds.every(id=>text(id,150));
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
