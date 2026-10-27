import type { EventNewsEntry,GameId } from "./types";
import { esportsGames } from "./types";

export type NewsCategory={id:string;name:string;color:string};
export type NewsImage={src:string;alt:string};
export type NewsContent={displayAt?:string;publishedOn?:string;occurredOn?:string;verifiedOn?:string;note?:string;game:GameId;eventId:string;categoryId:string;title:string;summary:string;metrics:{label:string;value:string}[];charts:NonNullable<EventNewsEntry["chart"]>[];images:NewsImage[];sources:{label:string;url:string}[]};
export type NewsPost={id:string;draft:NewsContent;published:NewsContent|null;publishedAt:string|null;updatedAt:string;deleted?:boolean};
export type NewsroomDocument={version:1;categories:NewsCategory[];gallery:NewsImage[];posts:NewsPost[]};
export const emptyNewsroom=():NewsroomDocument=>({version:1,categories:[],gallery:[],posts:[]});
export function blankNews(game:GameId):NewsContent{return {game,eventId:"",categoryId:"",title:"",summary:"",metrics:[],charts:[],images:[],sources:[]};}
export function safeNewsImage(src:unknown):src is string{return typeof src==="string"&&/^\/(?:dev\/esports-(?:studio-media|artwork)\/|assets\/|brand\/)[a-zA-Z0-9/_.?=&%-]+$/.test(src)&&!src.includes("..");}
export function newsContentErrors(value:unknown,categories:NewsCategory[],publishing=false):string[]{
  if(!value||typeof value!=="object")return ["News content is missing."];
  const v=value as NewsContent,errors:string[]=[];
  const validDay=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+"T00:00:00Z"))&&new Date(day+"T00:00:00Z").toISOString().slice(0,10)===day;
  if(v.displayAt!==undefined&&(typeof v.displayAt!=="string"||v.displayAt.length>50||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v.displayAt)||!Number.isFinite(Date.parse(v.displayAt))||!validDay(v.displayAt.slice(0,10))))errors.push("Choose a valid news date and time.");
  for(const key of ["publishedOn","occurredOn","verifiedOn"] as const)if(v[key]!==undefined&&!validDay(v[key]!))errors.push("Use a valid news date.");
  if(v.note!==undefined&&(typeof v.note!=="string"||v.note.length>6000))errors.push("Keep the news note under 6,000 characters.");
  if(!esportsGames.some(game=>game.id===v.game))errors.push("Choose a game.");
  if(typeof v.eventId!=="string"||v.eventId&&!/^[a-z0-9-]{3,96}$/.test(v.eventId))errors.push("Choose a valid event.");
  if(typeof v.categoryId!=="string"||v.categoryId&&!categories.some(category=>category.id===v.categoryId))errors.push("Choose an existing category.");
  if(typeof v.title!=="string"||v.title.length>180||publishing&&!v.title.trim())errors.push("Enter a title up to 180 characters.");
  if(typeof v.summary!=="string"||v.summary.length>6000||publishing&&!v.summary.trim())errors.push("Enter a description up to 6,000 characters.");
  if(!Array.isArray(v.metrics)||v.metrics.length>24||v.metrics.some(card=>typeof card.label!=="string"||typeof card.value!=="string"||card.label.length>120||card.value.length>180||publishing&&(!card.label.trim()||!card.value.trim())))errors.push("Check the news cards.");
  if(!Array.isArray(v.charts)||v.charts.length>8||v.charts.some(chart=>typeof chart.title!=="string"||chart.title.length>180||typeof chart.unit!=="string"||chart.unit.length>60||!Array.isArray(chart.points)||chart.points.length>40||publishing&&(!chart.title.trim()||!chart.points.length)||chart.points.some(point=>typeof point.label!=="string"||point.label.length>120||typeof point.value!=="number"||!Number.isFinite(point.value)||point.value<0||point.value>1e12)))errors.push("Graphs need a title and non-negative numeric values.");
  if(!Array.isArray(v.images)||v.images.length>12||v.images.some(image=>!safeNewsImage(image.src)||typeof image.alt!=="string"||image.alt.length>500||publishing&&!image.alt.trim()))errors.push("Choose gallery images and add image descriptions.");
  const safeSource=(url:unknown)=>{try{if(typeof url!=="string"||url.length>2000)return false;const parsed=new URL(url);return parsed.protocol==="https:"&&Boolean(parsed.hostname)&&!parsed.username&&!parsed.password;}catch{return false;}};
  if(!Array.isArray(v.sources)||v.sources.length>30||v.sources.some(source=>typeof source.label!=="string"||source.label.length>180||!safeSource(source.url)||publishing&&!source.label.trim()))errors.push("Sources need a label and an HTTPS link.");
  if(publishing&&!v.sources?.length)errors.push("Add at least one source before publishing.");
  return errors;
}
export function newsroomErrors(value:unknown):string[]{
  if(!value||typeof value!=="object")return ["Newsroom data is missing."];
  const d=value as NewsroomDocument;
  if(d.version!==1||!Array.isArray(d.categories)||d.categories.length>100||!Array.isArray(d.gallery)||d.gallery.length>2000||!Array.isArray(d.posts)||d.posts.length>2000)return ["Unsupported newsroom data."];
  const errors:string[]=[];
  const id=(value:unknown)=>typeof value==="string"&&/^[a-z0-9-]{3,96}$/.test(value);
  if(new Set(d.categories.map(c=>c.id)).size!==d.categories.length||d.categories.some(c=>!id(c.id)||typeof c.name!=="string"||!c.name.trim()||c.name.length>60||!/^#[a-f0-9]{6}$/i.test(c.color)))errors.push("Categories need unique IDs, a name and a colour.");
  if(new Set(d.categories.map(category=>category.name.trim().toLowerCase())).size!==d.categories.length||d.categories.some(category=>category.name.trim().toLowerCase()==="all"))errors.push("Use a distinct category name other than All.");
  if(d.gallery.some(image=>!safeNewsImage(image.src)||typeof image.alt!=="string"||image.alt.length>500))errors.push("Use safe gallery images.");
  if(new Set(d.posts.map(p=>p.id)).size!==d.posts.length)errors.push("News IDs must be unique.");
  for(const post of d.posts){if(!id(post.id))errors.push("Invalid news ID.");errors.push(...newsContentErrors(post.draft,d.categories));if(post.published)errors.push(...newsContentErrors(post.published,d.categories,true));}
  return [...new Set(errors)];
}
export function projectNewsroom(d:NewsroomDocument):({game:GameId;eventId:string;entry:EventNewsEntry})[]{
  return d.posts.filter(post=>!post.deleted&&post.published&&post.publishedAt).map(post=>{
    const content=post.published!,category=d.categories.find(category=>category.id===content.categoryId);
    return {game:content.game,eventId:content.eventId,entry:{id:post.id,eventId:content.eventId,displayAt:content.displayAt,publishedOn:content.displayAt?newsDisplayInput(content.displayAt).slice(0,10):content.publishedOn??post.publishedAt!.slice(0,10),publishedAt:content.displayAt??content.publishedOn??post.publishedAt!,occurredOn:content.occurredOn,verifiedOn:content.verifiedOn??"",note:content.note,category:category?.name??"",categoryColor:category?.color,title:content.title,summary:content.summary,metrics:content.metrics,charts:content.charts,images:content.images,sources:content.sources}};
  });
}

export function newsDisplayInput(value:string):string {const parsed=Date.parse(value);return Number.isFinite(parsed)?new Date(parsed+19800000).toISOString().slice(0,16):"";}
