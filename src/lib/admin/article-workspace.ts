import {mkdir,readFile,writeFile,rename,unlink,stat,rmdir} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import type {EditorArticle,EditorTopic,EditorAuthor} from "./article-editor-model";
import {authorLabel,authorIdentityKeys} from "./article-editor-model";
import {validPreviewArticle,validImage,articlePreviewErrors} from "./article-preview-store";
import {articleCompletion} from "./article-editor-model";

export type PublishedArticle={article:EditorArticle;path:string;updatedAt:string;native?:{editor:EditorArticle;content?:import("../content/types").PublicArticle;blog?:import("@/content/blog").BlogPost}};
export type ArticleWorkspace={version:1;revision:number;articles:EditorArticle[];topics:EditorTopic[];authors?:EditorAuthor[];published?:PublishedArticle[]};
export type WorkspaceCommand={revision:number}&({action:"author";author:EditorAuthor}|{action:"article";article:EditorArticle}|{action:"publish";article:EditorArticle;path:string;force?:boolean}|{action:"topic";topic:EditorTopic}|{action:"discard";id:string}|{action:"import";articles:EditorArticle[];topics:EditorTopic[]});
const empty=():ArticleWorkspace=>({version:1,revision:0,articles:[],topics:[]});
export const workspaceDirectory=()=>{
  const configured=process.env.ARTICLE_WORKSPACE_DIRECTORY;
  if(configured){if(!path.isAbsolute(configured))throw Error("WORKSPACE_NOT_CONFIGURED");return configured;}
  if(process.env.NODE_ENV==="production")throw Error("WORKSPACE_NOT_CONFIGURED");
  return path.join(process.cwd(),".local","article-room");
};
export function validPublishedPath(value:unknown):value is string{return typeof value==="string"&&/^\/(blog\/[a-z0-9][a-z0-9-]{0,199}|(news|guides)\/[a-z0-9][a-z0-9-]{0,99}\/[a-z0-9][a-z0-9-]{0,199})$/.test(value);}
/** Force publishing skips editorial completeness, never URL, date or storage protections. */
export function articlePublishErrors(article:EditorArticle,force=false){
  const ready=articleCompletion(article),errors=articlePreviewErrors(article);
  if(!force&&!ready.review)errors.push("Complete the article details, cover, sections and review before publishing, or confirm force publish.");
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(article.topic))errors.push("Choose a valid topic.");
  if(new Set(article.relatedIds).size!==article.relatedIds.length||article.relatedIds.includes(article.id))errors.push("Choose distinct related articles other than this article.");
  if(Date.parse(article.publishedAt+"+05:30")>Date.now()+60000)errors.push("Choose a publication time that has already arrived.");
  if(article.kind==="news"&&(!/^\d{4}-\d{2}-\d{2}$/.test(article.coverageDate)||!Number.isFinite(Date.parse(article.coverageDate))||new Date(article.coverageDate).toISOString().slice(0,10)!==article.coverageDate))errors.push("Choose a valid coverage date.");
  if(!force){
    const sections=(rows:EditorArticle["sections"])=>{for(const row of rows){if(row.image&&!row.image.alt.trim())errors.push("Add alt text to every section image.");sections(row.children);}};
    sections(article.sections);
  }
  return errors;
}
export function validWorkspaceTopic(value:unknown):value is EditorTopic{
  if(!value||typeof value!=="object")return false;
  const row=value as EditorTopic;
  return typeof row.id==="string"&&/^[a-z0-9][a-z0-9-]{0,99}$/.test(row.id)&&typeof row.label==="string"&&row.label.trim().length>0&&row.label.length<=100&&["blog","news","guide"].includes(row.kind)&&/^#[0-9a-f]{6}$/i.test(row.accent);
}
export function validWorkspaceAuthor(value:unknown):value is EditorAuthor{
  if(!value||typeof value!=="object")return false;
  const row=value as EditorAuthor;
  return ["id","sourceName","name","gamertag","title","bio"].every(key=>typeof row[key as keyof EditorAuthor]==="string")&&row.id.length>0&&row.id.length<=600&&row.sourceName.length<=500&&row.name.trim().length>0&&row.name.length<=150&&row.gamertag.length<=100&&row.title.length<=150&&row.bio.length<=2000&&(row.aliases===undefined||(Array.isArray(row.aliases)&&row.aliases.length<=200&&row.aliases.every(name=>typeof name==="string"&&name.length<=500)))&&validImage(row.photo);
}
export function validWorkspaceCommand(value:unknown):value is WorkspaceCommand{
  if(!value||typeof value!=="object")return false;
  const row=value as WorkspaceCommand;
  if(!Number.isSafeInteger(row.revision)||row.revision<0)return false;
  if(row.action==="author")return validWorkspaceAuthor(row.author);
  if(row.action==="article")return validPreviewArticle(row.article);
  if(row.action==="publish")return (row.force===undefined||typeof row.force==="boolean")&&validPreviewArticle(row.article)&&validPublishedPath(row.path)&&row.path.startsWith(`/${row.article.kind==="guide"?"guides":row.article.kind}/`)&&articlePublishErrors(row.article,row.force===true).length===0;
  if(row.action==="topic")return validWorkspaceTopic(row.topic);
  if(row.action==="discard")return typeof row.id==="string"&&row.id.startsWith("local:")&&row.id.length<=150;
  return row.action==="import"&&Array.isArray(row.articles)&&row.articles.length<=200&&row.articles.every(validPreviewArticle)&&Array.isArray(row.topics)&&row.topics.length<=300&&row.topics.every(validWorkspaceTopic);
}
export async function readArticleWorkspace(directory?:string):Promise<ArticleWorkspace>{
  if(!directory&&process.env.ARTICLE_DATABASE_URL){const {articleRepository}=await import("./article-repository.mjs");return articleRepository().read();}
  directory??=workspaceDirectory();
  try{
    const value=JSON.parse(await readFile(path.join(directory,"workspace.json"),"utf8"));
    if(value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<0||!Array.isArray(value.articles)||!value.articles.every(validPreviewArticle)||!Array.isArray(value.topics)||!value.topics.every(validWorkspaceTopic)||(value.authors!==undefined&&(!Array.isArray(value.authors)||value.authors.length>200||!value.authors.every(validWorkspaceAuthor))))throw Error("WORKSPACE_INVALID");
    if(value.published!==undefined&&(!Array.isArray(value.published)||value.published.some((row:PublishedArticle)=>!validPreviewArticle(row.article)||!validPublishedPath(row.path)||!Number.isFinite(Date.parse(row.updatedAt)))))throw Error("WORKSPACE_INVALID");
    return value;
  }catch(error){if((error as NodeJS.ErrnoException).code==="ENOENT")return empty();throw error;}
}
// Serialize writes across route hot reloads. Disk replacement is atomic, so a failed save keeps the previous file.
const queueKey=Symbol.for("infirals.article-workspace.write-queue");
const state=globalThis as typeof globalThis&{[queueKey]?:Promise<unknown>};
export function writeArticleWorkspace(command:WorkspaceCommand,directory?:string,actor?:string):Promise<ArticleWorkspace>{
  if(!directory&&process.env.ARTICLE_DATABASE_URL){if(!actor)return Promise.reject(Error("FORBIDDEN"));return import("./article-repository.mjs").then(({articleRepository})=>articleRepository().write(actor,command));}
  directory??=workspaceDirectory();
  const diskDirectory=directory;
  const operation=(state[queueKey]??Promise.resolve()).catch(()=>{}).then(async()=>{
    if(!validWorkspaceCommand(command))throw Error("INVALID_COMMAND");
    await mkdir(diskDirectory,{recursive:true});
    const lock=path.join(diskDirectory,".write-lock"),started=Date.now();
    while(true){try{await mkdir(lock);break;}catch(error){if((error as NodeJS.ErrnoException).code!=="EEXIST")throw error;const info=await stat(lock).catch(error=>{if((error as NodeJS.ErrnoException).code==="ENOENT")return null;throw error;});if(!info)continue;const age=Date.now()-info.mtimeMs;if(age>60000){const pid=Number(await readFile(path.join(lock,"pid"),"utf8").catch(()=>"0"));let alive=pid===process.pid;try{if(pid>0){process.kill(pid,0);alive=true;}}catch(error){alive=(error as NodeJS.ErrnoException).code!=="ESRCH";}if(!alive){await unlink(path.join(lock,"pid")).catch(()=>{});await rmdir(lock).catch(()=>{});continue;}}if(Date.now()-started>10000)throw Error("WORKSPACE_BUSY");await new Promise(resolve=>setTimeout(resolve,50));}}
    try{
    await writeFile(path.join(lock,"pid"),String(process.pid));
    const current=await readArticleWorkspace(diskDirectory);
    const next=applyWorkspaceCommand(current,command),body=JSON.stringify(next);
    await mkdir(diskDirectory,{recursive:true});
    const temporary=path.join(diskDirectory,`workspace-${randomUUID()}.tmp`);
    try{await writeFile(temporary,body,{encoding:"utf8",mode:0o600,flag:"wx"});await rename(temporary,path.join(diskDirectory,"workspace.json"));}
    finally{await unlink(temporary).catch(()=>{});}
    return next;
    }finally{await unlink(path.join(lock,"pid")).catch(()=>{});await rmdir(lock).catch(()=>{});}
  });
  state[queueKey]=operation;return operation;
}

export function applyWorkspaceCommand(current:ArticleWorkspace,command:WorkspaceCommand):ArticleWorkspace{
  if(!validWorkspaceCommand(command))throw Error("INVALID_COMMAND");
    if(command.revision!==current.revision)throw Error("REVISION_CONFLICT");
    let articles=current.articles,topics=current.topics;
    let authors=current.authors??[];
    let published=current.published??[];
    if(command.action==="discard"&&published.some(row=>row.article.id===command.id))throw Error("PUBLISHED_DISCARD");
    if(command.action==="author"){const before=authors.find(row=>row.id===command.author.id);const author={...command.author,aliases:Array.from(new Set([...(command.author.aliases??[]),...(before?.aliases??[]),...(before?[authorLabel(before)]:[])]))};if(authors.some(row=>row.id!==author.id&&authorIdentityKeys(row).some(key=>authorIdentityKeys(author).includes(key))))throw Error("AUTHOR_CONFLICT");authors=[author,...authors.filter(row=>row.id!==author.id)];}
    if(command.action==="article")articles=[command.article,...articles.filter(row=>row.id!==command.article.id)];
    if(command.action==="publish"){
      if(published.some(row=>row.path===command.path&&row.article.id!==command.article.id))throw Error("PATH_CONFLICT");
      const before=published.find(row=>row.article.id===command.article.id);
      if(before&&(before.path!==command.path||before.article.kind!==command.article.kind))throw Error("PATH_CONFLICT");
      published=[{article:structuredClone(command.article),path:command.path,updatedAt:new Date().toISOString(),...(before?.native?{native:before.native}:{})},...published.filter(row=>row.article.id!==command.article.id)];
      articles=[command.article,...articles.filter(row=>row.id!==command.article.id)];
    }
    if(command.action==="topic")topics=[command.topic,...topics.filter(row=>row.id!==command.topic.id||row.kind!==command.topic.kind)];
    if(command.action==="discard")articles=articles.filter(row=>row.id!==command.id);
    if(command.action==="import"){
      if(current.revision!==0)throw Error("REVISION_CONFLICT");
      articles=Array.from(new Map(command.articles.map(row=>[row.id,row])).values());
      topics=Array.from(new Map(command.topics.map(row=>[`${row.kind}:${row.id}`,row])).values());
    }
    if(articles.length>200||topics.length>300||authors.length>200)throw Error("WORKSPACE_FULL");
    const next:ArticleWorkspace={version:1,revision:current.revision+1,articles,topics,authors,...(published.length?{published}:{})},body=JSON.stringify(next);
    if(Buffer.byteLength(body)>50*1024*1024)throw Error("WORKSPACE_FULL");
  return next;
}
