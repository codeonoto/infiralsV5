import "server-only";
import { cache } from "react";
import { publicStudioSnapshot } from "./studio-server";
import { emptyNewsroom,projectNewsroom } from "./newsroom";
import type { EventArticleLink, EventNewsEntry } from "./types";
import { projectArticleCoverage } from "./article-coverage";
export const newsroomPublicState=cache(async()=>{
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return {news:[],managedIds:[] as string[]};
 const document=(await publicStudioSnapshot(true)).newsroom??emptyNewsroom();
 return {news:projectNewsroom(document),managedIds:document.posts.map((post:{id:string})=>post.id)};
});
export const publishedNews=cache(async()=>(await newsroomPublicState()).news);
export async function withEventNews<T extends {id:string;name?:string;news?:EventNewsEntry[];articleLinks?:EventArticleLink[]}>(event:T):Promise<T>{
 if(!event)return event;
 const [state,articles]=await Promise.all([newsroomPublicState(),projectArticleCoverage({id:event.id,name:event.name??"",articleLinks:event.articleLinks})]),managed=new Set(state.managedIds);
 const news=state.news.filter(post=>post.eventId===event.id).map(post=>({...post.entry,eventName:event.name}));
 return {...event,news:[...(event.news??[]).filter(entry=>!managed.has(entry.id)&&!articles.some(article=>article.id===entry.id)).map(entry=>({...entry,eventId:event.id,eventName:event.name})),...news,...articles]};
}
