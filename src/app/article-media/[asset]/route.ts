import {readArticleWorkspace} from "@/lib/admin/article-workspace";
import {articleMediaAsset,hasMediaReference,downloadArticleImage} from "@/lib/admin/article-media";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {scopeArticleWorkspace} from "@/lib/admin/article-permissions.mjs";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{asset:string}>}){
  const {asset}=await params;if(!articleMediaAsset.test(asset))return new Response(null,{status:404});
  const src=`/article-media/${asset}`,saved=await readArticleWorkspace();
  const published=hasMediaReference(saved.published??[],src)||hasMediaReference(saved.authors??[],src);
  if(!published){try{const identity=await requireAdminIdentity();if(!canEditArticles(identity.role)||!hasMediaReference(scopeArticleWorkspace(identity,saved).articles,src))return new Response(null,{status:404});}catch{return new Response(null,{status:404});}}
  try{return new Response(await downloadArticleImage(asset),{headers:{"Content-Type":`image/${asset.split(".").at(-1)}`,"Cache-Control":published?"public, max-age=31536000, immutable":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"}});}catch{return new Response(null,{status:404});}
}
