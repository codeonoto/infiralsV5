import {normalizeArticleUploads} from "@/lib/admin/article-media";
import {copyArticleTeamLogos} from "@/lib/admin/article-logo-copy";
import {studioOriginAllowed} from "@/lib/esports/studio-origin";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {readArticleWorkspace,writeArticleWorkspace,validWorkspaceCommand,articlePublishErrors} from "@/lib/admin/article-workspace";
import {articleRoomRecords,articleEditorCatalog} from "@/lib/admin/article-room";
import {validPreviewArticle} from "@/lib/admin/article-preview-store";
import {indexNowOrigin,submitIndexNow} from "@/lib/indexnow.mjs";
import {after} from "next/server";

import {readArticleWorkspaceFor} from '@/lib/admin/article-access';
import {authorizeArticleCommand} from '@/lib/admin/article-permissions.mjs';

export const runtime="nodejs";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))return reply({error:"Not allowed."},403);
  try{return reply(await readArticleWorkspaceFor(identity));}catch{return reply({error:"Saved articles could not be loaded. Try again."},500);}
}
export async function POST(request:Request){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))return reply({error:"Not allowed."},403);
  if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return reply({error:"Save from the Article Room on this site."},403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reply({error:"Invalid save request."},415);
  const limit=15*1024*1024;
  if(Number(request.headers.get("content-length"))>limit)return reply({error:"Article is too large. Use smaller images."},413);
  let value:unknown;
  try{
    const reader=request.body?.getReader();if(!reader)return reply({error:"Missing article."},400);
    const decoder=new TextDecoder();let body="",size=0;
    while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>limit){await reader.cancel();return reply({error:"Article is too large. Use smaller images."},413);}body+=decoder.decode(chunk.value,{stream:true});}
    value=JSON.parse(body+decoder.decode());
  }catch{return reply({error:"Invalid save request."},400);}
  if(!value||typeof value!=="object")return reply({error:"Invalid save request."},400);
  let current:Awaited<ReturnType<typeof readArticleWorkspace>>;
  try{
    current=await readArticleWorkspace();
    authorizeArticleCommand(identity,current,value);
  }
  catch(error){return reply({error:error instanceof Error&&error.message==='AUTHOR_FORBIDDEN'?"Use the author linked to your account.":"This account cannot make that change."},403);}
  const command=value as {action?:string;article?:import("@/lib/admin/article-editor-model").EditorArticle;path?:string;force?:boolean};
  if(command?.action==="publish"&&validPreviewArticle(command.article)){
    try{
      const saved=current,base=articleRoomRecords(),original=base.find(row=>row.id===command.article!.id),previous=saved.published?.find(row=>row.article.id===command.article!.id);
      if(original&&original.kind!==command.article!.kind)return reply({error:"Keep the type of an existing published article. Create a new article to use another type.",errors:[{message:"Keep the type of an existing published article.",tab:"details"}]},400);
      const errors=articlePublishErrors(command.article,command.force===true);
      if(errors.length)return reply({error:errors[0].message,errors},400);
      if(![...articleEditorCatalog().topics,...saved.topics].some(row=>row.id===command.article!.topic&&row.kind===command.article!.kind))return reply({error:"Save this topic before publishing the article.",errors:[{message:"Save this topic before publishing the article.",tab:"details"}]},400);
      const visible=new Set([...base.filter(row=>row.path).map(row=>row.id),...(saved.published??[]).map(row=>row.article.id)]);
      if(command.article.relatedIds.some(id=>id===command.article!.id||!visible.has(id)))return reply({error:"Related articles must already be published.",errors:[{message:"Related articles must already be published.",tab:"related"}]},400);
      const slug=command.article.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,120)||"article";
      const suffix=command.article.id.replace(/[^a-z0-9]/gi,"").slice(-12).toLowerCase();
      command.path=previous?.path??original?.path??(command.article.kind==="blog"?`/blog/${slug}-${suffix}`:`/${command.article.kind==="guide"?"guides":"news"}/${command.article.topic}/${slug}-${suffix}`);
    }catch{return reply({error:"The publication could not be prepared. Check persistent article storage."},503);}
  }
  if(!validWorkspaceCommand(value))return reply({error:"Check the article fields before saving."},400);
  try{
    const saved=await writeArticleWorkspace(await copyArticleTeamLogos(await normalizeArticleUploads(value)),undefined,identity.actor);
    const changedPath=value.action==="publish"?value.path:value.action==="delete"?current.published?.find(row=>row.article.id===value.id)?.path:undefined;
    if(changedPath&&process.env.NODE_ENV==="production"&&request.headers.get("origin")===indexNowOrigin){
      after(async()=>{
        try{await submitIndexNow([changedPath]);}
        catch(error){console.warn("IndexNow article notification failed",changedPath,error);}
      });
    }
    return reply(saved);
  }catch(error){
    if(error instanceof Error&&['FORBIDDEN','AUTHOR_FORBIDDEN'].includes(error.message))return reply({error:"This account cannot make that change."},403);
    if(error instanceof Error&&["ACCOUNT_ALREADY_LINKED","AUTHOR_ALREADY_LINKED"].includes(error.message))return reply({error:"This account or author is already linked. Edit the existing linked author instead."},409);
    if(error instanceof Error&&error.message==="ACCOUNT_NOT_CONFIRMED")return reply({error:"Choose an existing account with a verified email."},400);
    if(error instanceof Error&&["ROLE_CONFLICT","PROTECTED_OWNER"].includes(error.message))return reply({error:"This account has another workspace role. Manage that role in Access & roles."},409);
    if(error instanceof Error&&error.message==="AUTHOR_CONFLICT")return reply({error:"This name or gamertag belongs to another saved author."},409);
    if(error instanceof Error&&error.message==="REVISION_CONFLICT")return reply({error:"Another tab saved changes. Reload the Article Room before saving again."},409);
    if(error instanceof Error&&error.message==="WORKSPACE_FULL")return reply({error:"Article storage is full. Use smaller images or remove unused drafts."},413);
    if(error instanceof Error&&["PATH_CONFLICT","PUBLISHED_DISCARD"].includes(error.message))return reply({error:"Published article URLs are protected."},409);
    if(error instanceof Error&&error.message==="ARTICLE_NOT_FOUND")return reply({error:"This article no longer exists. Refresh the room."},404);
    return reply({error:"The article could not be saved. Try again."},500);
  }
}

