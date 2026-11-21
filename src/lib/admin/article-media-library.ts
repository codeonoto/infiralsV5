import "server-only";
import {altFromImageName,articleImages,type EditorArticle,type EditorImage} from "./article-editor-model";
import {articleEditorCatalog} from "./article-room";
import {readArticleWorkspace,type ArticleWorkspace} from "./article-workspace";
import type {AdminIdentity} from "../esports/admin-page-access";
import {managesAllGames} from "../esports/studio-permissions.mjs";
import {readArticleWorkspaceFor} from "./article-access";
import {listStoredArticleMedia} from "./article-media";

export type ArticleMediaOrigin="bundled"|"workspace"|"stored";
export type ArticleMediaItem={src:string;alt:string;caption:string;credit:string;width?:number;height?:number;name:string;origin:ArticleMediaOrigin};

const maxMediaItems=800;

function fileName(src:string){
  try{
    const path=src.split("?")[0].split("#")[0];
    const last=decodeURIComponent(path.split("/").pop()??"");
    return last&&!last.startsWith("data:")?last:"Article image";
  }catch{return "Article image";}
}
/** Media-library src values must be shareable URLs; base64 drafts stay in the draft. */
const listable=(src:string)=>src.startsWith("/")||src.startsWith("https://");

function fromEditorImage(image:EditorImage,origin:ArticleMediaOrigin):ArticleMediaItem{
  return {
    src:image.src,
    alt:image.alt.trim(),
    caption:image.caption??"",
    credit:image.credit??"",
    ...(image.width?{width:image.width}:{}),
    ...(image.height?{height:image.height}:{}),
    name:image.name?.trim()||fileName(image.src),
    origin,
  };
}

/** First entry wins for origin, but missing alt/caption/credit/size details are merged across sources. */
function mergeMedia(map:Map<string,ArticleMediaItem>,item:ArticleMediaItem){
  if(!item.src||!listable(item.src))return;
  const existing=map.get(item.src);
  if(!existing){map.set(item.src,{...item,alt:item.alt||altFromImageName(item.name)});return;}
  const width=existing.width??item.width,height=existing.height??item.height;
  map.set(item.src,{
    ...existing,
    alt:existing.alt||item.alt||altFromImageName(item.name),
    caption:existing.caption||item.caption,
    credit:existing.credit||item.credit,
    ...(width?{width}:{}),
    ...(height?{height}:{}),
  });
}

/**
 * Media available to the Article Room:
 * 1. bundled editorial assets (the historical catalog),
 * 2. every image referenced by a saved draft or a published workspace article,
 * 3. durable `/article-media/` objects when Supabase storage is configured.
 * Deduplicated by `src`; drafts with base64 data URLs are skipped (they already live in the draft).
 */
export async function listMediaLibrary(identity?:AdminIdentity,readScopedWorkspace?:()=>Promise<ArticleWorkspace>):Promise<ArticleMediaItem[]>{
  const items=new Map<string,ArticleMediaItem>();
  for(const image of articleEditorCatalog().media)mergeMedia(items,fromEditorImage(image,"bundled"));

  let saved:EditorArticle[]=[];
  try{
    const workspace=await (readScopedWorkspace?readScopedWorkspace():identity?readArticleWorkspaceFor(identity):readArticleWorkspace()),articles=new Map<string,EditorArticle>();
    for(const article of workspace.articles??[])articles.set(article.id,article);
    for(const published of workspace.published??[])if(published?.article)articles.set(published.article.id,published.article);
    saved=Array.from(articles.values());
  }catch(error){
    if(readScopedWorkspace)throw error;
    // A missing workspace does not block the bundled catalogue in Article Room.
  }
  for(const article of saved)for(const image of articleImages(article))mergeMedia(items,fromEditorImage(image,"workspace"));

  for(const stored of !readScopedWorkspace&&(!identity||managesAllGames(identity.role))?await listStoredArticleMedia():[])mergeMedia(items,{src:stored.src,alt:stored.alt,caption:"",credit:"",name:stored.name,origin:"stored"});

  return Array.from(items.values()).slice(0,maxMediaItems);
}
