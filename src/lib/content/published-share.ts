import "server-only";
import {publicWorkspace} from "./published-workspace";
import {shareCardArticle,type ShareCardArticle} from "./share-card";
import {articlePublicId,authorLabel} from "../admin/article-editor-model";
import {findSavedAuthor} from "./author-profile";
export async function publishedShareArticle(id:string):Promise<ShareCardArticle|null>{
  const saved=await publicWorkspace(),row=saved.published?.find(row=>articlePublicId(row.article.id)===id||row.article.id===id);
  const base=shareCardArticle(id);
  if(!row){if(!base)return null;const author=findSavedAuthor(base.author,saved.authors??[]),topic=saved.topics.find(t=>t.id===base.topic.toLowerCase()&&t.kind===base.kind.toLowerCase());return {...base,author:author?authorLabel(author):base.author,topic:topic?.label??base.topic,colour:topic?.accent??base.colour};}
  const a=row.article,topic=saved.topics.find(t=>t.id===a.topic&&t.kind===a.kind),author=findSavedAuthor(a.author,saved.authors??[]);
  return {id,title:a.title,summary:a.summary,path:row.path,image:a.banner?.src??null,topic:topic?.label??a.topic,kind:a.kind==="blog"?"Blog":a.kind==="guide"?"Guide":"News",author:author?authorLabel(author):a.author,portrait:base?.portrait??"/assets/accounts/infirals-coin-carbon-yellow.png",illustration:base?.illustration??null,colour:a.customAccent?a.accent:topic?.accent??a.accent,soft:"#f0efed",line:"#c5c5c5",ink:"#292929",muted:"#626262"};
}
