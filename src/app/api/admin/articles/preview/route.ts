import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {studioOriginAllowed} from "@/lib/esports/studio-origin";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {saveArticlePreview,validPreviewArticle,articlePreviewErrors} from "@/lib/admin/article-preview-store";
import {copyArticleTeamLogos} from "@/lib/admin/article-logo-copy";
import type {EditorArticle} from "@/lib/admin/article-editor-model";

import {readArticleWorkspace} from '@/lib/admin/article-workspace';
import {authorizeArticleCommand} from '@/lib/admin/article-permissions.mjs';

export async function POST(request:Request){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))return Response.json({error:"Not allowed."},{status:403});
  if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return Response.json({error:"Open the editor on this site to preview."},{status:403});
  if(!request.headers.get("content-type")?.startsWith("application/json"))return Response.json({error:"Invalid preview."},{status:415});
  const limit=15*1024*1024;
  if(Number(request.headers.get("content-length"))>limit)return Response.json({error:"Preview is too large. Use smaller images."},{status:413});
  let body="",size=0;
  try{
    const reader=request.body?.getReader(),decoder=new TextDecoder();
    if(!reader)throw Error();
    while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>limit){await reader.cancel();return Response.json({error:"Preview is too large. Use smaller images."},{status:413});}body+=decoder.decode(chunk.value,{stream:true});}
    body+=decoder.decode();const article:unknown=JSON.parse(body);
    if(!validPreviewArticle(article))return Response.json({error:"Check your article fields and images before previewing."},{status:400});
    try{authorizeArticleCommand(identity,await readArticleWorkspace(),{action:'article',article});}
    catch{return Response.json({error:"Preview your own article with your linked author."},{status:403});}
    const errors=articlePreviewErrors(article);
    if(errors.length)return Response.json({error:errors.join(" ")},{status:400});
    const normalized=await copyArticleTeamLogos(article);
    const token=saveArticlePreview(identity.actor,normalized as EditorArticle);
    return Response.json({url:`/article-preview/${token}`},{headers:{"Cache-Control":"private, no-store"}});
  }catch{return Response.json({error:"The preview could not be prepared. Try again."},{status:400});}
}
