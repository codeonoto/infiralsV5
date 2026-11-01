import {cache} from "react";
import {framingStyle,sectionBlocks} from "../admin/article-editor-model";
import "server-only";
import {readArticleWorkspace,type ArticleWorkspace,type PublishedArticle} from "../admin/article-workspace";
import type {ContentCard} from "./types";
import {publicContent} from "./registry";
import {blogPosts,type BlogPost} from "@/content/blog";

export const publicWorkspace=cache(async():Promise<ArticleWorkspace>=>{
  if(process.env.NODE_ENV==="production"&&!process.env.ARTICLE_DATABASE_URL&&!process.env.ARTICLE_WORKSPACE_DIRECTORY)return {version:1,revision:0,articles:[],topics:[]};
  return readArticleWorkspace();
});
export function publishedCard(row:PublishedArticle,saved:ArticleWorkspace):ContentCard{
  const a=row.article,topic=saved.topics.find(t=>t.id===a.topic&&t.kind===a.kind),image=a.banner;
  return {id:a.id,kind:a.kind as ContentCard["kind"],format:row.native?.content?.format??(a.kind==="guide"?"how-to":"story"),topic:a.topic as ContentCard["topic"],topicLabel:topic?.label,accent:a.customAccent?a.accent:topic?.accent??a.accent,path:row.path,title:a.title,summary:a.summary,publishedAt:new Date(a.publishedAt+"+05:30").toISOString(),updatedAt:row.updatedAt,coverageDate:a.kind==="news"?a.coverageDate:undefined,relatedStyle:image?framingStyle(image,"related"):undefined,coverStyle:image?framingStyle(image,"card"):undefined,hero:image?{id:a.id+":cover",src:image.src,alt:image.alt,caption:image.caption,credit:image.credit,mobileSrc:null,width:1600,height:900}:null};
}
export function workspaceCards(saved:ArticleWorkspace,kind:"news"|"guide",topic?:string){
  const overlay=(saved.published??[]).filter(row=>row.article.kind===kind).map(row=>publishedCard(row,saved));
  return [...overlay,...publicContent.cards(kind).filter(row=>!overlay.some(edit=>edit.id===row.id))].filter(row=>!topic||row.topic===topic).map(row=>{const edited=saved.topics.find(t=>t.kind===kind&&t.id===row.topic);return edited?{...row,topicLabel:edited.label,accent:overlay.some(edit=>edit.id===row.id)?row.accent:edited.accent}:row;}).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
}
export function workspaceBlogs(saved:ArticleWorkspace):BlogPost[]{
  const overlay=(saved.published??[]).filter(row=>row.article.kind==="blog").map(row=>{
    const a=row.article,original=row.native?.blog??blogPosts.find(post=>`blog:${post.slug}`===a.id),topic=saved.topics.find(t=>t.kind==="blog"&&t.id===a.topic);
    const paragraphs=(rows:typeof a.sections):{text:string}[]=>rows.flatMap(section=>sectionBlocks(section).flatMap(block=>block.type==="text"?[{text:block.text}]:block.type==="callout"?[{text:`${block.title}\n\n${block.text}`}]:[]));
    return {...original,accent:a.customAccent?a.accent:topic?.accent??a.accent,imageStyle:a.banner?framingStyle(a.banner,"card"):undefined,slug:row.path.split("/").at(-1)!,title:a.title,excerpt:a.summary,topic:(topic?.label??a.topic) as BlogPost["topic"],format:original?.format??"Opinion",layout:original?.layout??"editorial",image:a.banner?.src??"",imageAlt:a.banner?.alt??"",author:a.author,published:new Date(a.publishedAt+"+05:30").toISOString(),sections:original&&row.native&&JSON.stringify(row.native.editor.sections)===JSON.stringify(a.sections)?original.sections:a.sections.map(section=>({id:section.id,title:section.title,paragraphs:paragraphs([section])})),sources:a.sources.map(source=>({title:source.title,url:source.url}))} as BlogPost;
  });
  return [...overlay,...blogPosts.filter(post=>!overlay.some(edit=>edit.slug===post.slug)).map(post=>{const key=post.topic.toLowerCase()==="creators"?"creator":post.topic.toLowerCase(),topic=saved.topics.find(t=>t.kind==="blog"&&t.id===key);return topic?{...post,topic:topic.label as BlogPost["topic"],accent:topic.accent}:post;})].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));
}
/** The card universe shared by the published page and the editor preview (workspace overlay + static registry). */
export type RelatedRailCard=Pick<ContentCard,"id"|"path"|"title"|"summary"|"shortTitle"|"shortSummary"|"topicLabel"|"accent"|"relatedStyle"> & {topic?:string;kind?:string;label?:string;hero?:ContentCard["hero"]};
export function relatedCardsFor(relatedIds:string[],saved:ArticleWorkspace):RelatedRailCard[]{
  const cards:RelatedRailCard[]=[
    ...workspaceCards(saved,"news"),
    ...workspaceCards(saved,"guide"),
    ...workspaceBlogs(saved).map(post=>({id:saved.published?.find(row=>row.path===`/blog/${post.slug}`)?.article.id??`blog:${post.slug}`,topic:post.topic,kind:"blog",label:"Blog",path:`/blog/${post.slug}`,title:post.title,summary:post.excerpt,hero:{id:`blog:${post.slug}`,src:post.image,alt:post.imageAlt,caption:"",credit:"",mobileSrc:null,width:1600,height:900}})),
  ];
  return relatedIds.flatMap(id=>{const card=cards.find(item=>item.id===id);return card?[card]:[];});
}

