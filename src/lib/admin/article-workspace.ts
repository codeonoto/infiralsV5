import {mkdir,readFile,writeFile,rename,unlink,stat,rmdir} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import type {EditorArticle,EditorTopic,EditorAuthor} from "./article-editor-model";
import {authorLabel,authorIdentityKeys,sectionImages} from "./article-editor-model";
import {validPreviewArticle,validImage,articlePreviewErrors,} from "./article-preview-store";
import {articleCompletion} from "./article-editor-model";
import {validSource} from "./article-editor-model";

export type PublishedArticle={article:EditorArticle;path:string;updatedAt:string;native?:{editor:EditorArticle;content?:import("../content/types").PublicArticle;blog?:import("@/content/blog").BlogPost}};
export type ArticleWorkspace={version:1;revision:number;articles:EditorArticle[];topics:EditorTopic[];authors?:EditorAuthor[];published?:PublishedArticle[];owners?:Record<string,string>};
export type WorkspaceCommand={revision:number}&({action:"author";author:EditorAuthor;accountLink?:{userId:string;access:"keep"|"grant"|"revoke"}}|{action:"article";article:EditorArticle}|{action:"publish";article:EditorArticle;path:string;force?:boolean}|{action:"topic";topic:EditorTopic}|{action:"discard";id:string}|{action:"delete";id:string}|{action:"import";articles:EditorArticle[];topics:EditorTopic[]});
export type PublishIssue={message:string;tab:"details"|"cover"|"sections"|"sources"|"related"|"publish";sectionId?:string};
const empty=():ArticleWorkspace=>({version:1,revision:0,articles:[],topics:[]});
export const workspaceDirectory=()=>{
  const configured=process.env.ARTICLE_WORKSPACE_DIRECTORY;
  if(configured){if(!path.isAbsolute(configured))throw Error("WORKSPACE_NOT_CONFIGURED");return configured;}
  if(process.env.NODE_ENV==="production")throw Error("WORKSPACE_NOT_CONFIGURED");
  return path.join(process.cwd(),".local","article-room");
};
export function validPublishedPath(value:unknown):value is string{return typeof value==="string"&&/^\/(blog\/[a-z0-9][a-z0-9-]{0,199}|(news|guides)\/[a-z0-9][a-z0-9-]{0,99}\/[a-z0-9][a-z0-9-]{0,199})$/.test(value);}
/**
 * Everything that must be fixed before publication, with the editor tab that owns it.
 * Force publishing skips editorial completeness, but image alt text is always required
 * (owner decision: accessibility and search value are not optional).
 */
export function articlePublishErrors(article:EditorArticle,force=false):PublishIssue[]{
  const issues:PublishIssue[]=[];
  const add=(message:string,tab:PublishIssue["tab"],sectionId?:string)=>{if(!issues.some(issue=>issue.message===message))issues.push({message,tab,sectionId});};
  for(const message of articlePreviewErrors(article))add(message,"publish");
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(article.topic))add("Choose a valid topic.","details");
  if(new Set(article.relatedIds).size!==article.relatedIds.length||article.relatedIds.includes(article.id))add("Choose distinct related articles other than this article.","related");
  if(Date.parse(article.publishedAt+"+05:30")>Date.now()+60000)add("Choose a publication time that has already arrived.","details");
  if(article.kind==="news"&&(!/^\d{4}-\d{2}-\d{2}$/.test(article.coverageDate)||!Number.isFinite(Date.parse(article.coverageDate))||new Date(article.coverageDate).toISOString().slice(0,10)!==article.coverageDate))add("Choose a valid coverage date.","details");
  if(!force)for(const issue of articleCompletion(article).issues)add(issue.label,issue.tab,issue.sectionId);
  if(article.banner&&!article.banner.alt.trim())add("Add alt text for the cover image.","cover");
  const walk=(rows:EditorArticle["sections"])=>{for(const row of rows){
    if(sectionImages(row).some(image=>!image.alt.trim()))add(`Add alt text to every image in "${row.title.trim()||"a section"}".`,"sections",row.id);
    walk(row.children);
  }};
  walk(article.sections);
  article.sources.forEach((source,index)=>{if(!validSource(source))add(`Fix source ${index+1}: add a title and a complete http(s) URL.`,"sources");});
  return issues;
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
  if(row.action==="author")return validWorkspaceAuthor(row.author)&&(row.accountLink===undefined||(!!row.accountLink&&typeof row.accountLink==="object"&&typeof row.accountLink.userId==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(row.accountLink.userId)&&["keep","grant","revoke"].includes(row.accountLink.access)));
  if(row.action==="article")return validPreviewArticle(row.article);
  if(row.action==="publish")return (row.force===undefined||typeof row.force==="boolean")&&validPreviewArticle(row.article)&&validPublishedPath(row.path)&&row.path.startsWith(`/${row.article.kind==="guide"?"guides":row.article.kind}/`)&&articlePublishErrors(row.article,row.force===true).length===0;
  if(row.action==="topic")return validWorkspaceTopic(row.topic);
  if(row.action==="discard")return typeof row.id==="string"&&row.id.startsWith("local:")&&row.id.length<=150;
  if(row.action==="delete")return typeof row.id==="string"&&row.id.length>0&&row.id.length<=150;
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
  if(command.action==="author"&&command.accountLink)return Promise.reject(Error("ARTICLE_DATABASE_NOT_CONFIGURED"));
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
    if(command.action==="delete"){
      if(!articles.some(row=>row.id===command.id)&&!published.some(row=>row.article.id===command.id))throw Error("ARTICLE_NOT_FOUND");
      articles=articles.filter(row=>row.id!==command.id);
      published=published.filter(row=>row.article.id!==command.id);
    }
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

