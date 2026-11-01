import {readArticleWorkspace} from "@/lib/admin/article-workspace";
import {articlePreviewErrors} from "@/lib/admin/article-preview-store";
import {readPublicAuthors} from "@/lib/content/author-profile-server";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {readArticlePreview} from "@/lib/admin/article-preview-store";
import {relatedBlockIds} from "@/lib/admin/article-editor-model";
import {relatedCardsFor} from "@/lib/content/published-workspace";
import {PublicArticlePreview} from "@/components/admin/article-editor/public-preview";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Article preview",robots:{index:false,follow:false,noarchive:true},referrer:"same-origin"};
export default async function Page({params}:{params:Promise<{token:string}>}){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))notFound();
  const {token}=await params,article=readArticlePreview(identity.actor,token);
  if(!article)notFound();
  if(articlePreviewErrors(article).length)return <main><h1>Preview needs an update</h1><p>Reopen the editor and check the publication date and source links.</p></main>;
  const saved=await readArticleWorkspace();
  const topicLabel=saved.topics?.find(topic=>topic.kind===article.kind&&topic.id===article.topic)?.label;
  const authors=await readPublicAuthors([article.author]);
  const relatedCards=relatedCardsFor(article.relatedIds,saved);
  const relatedBlocks=relatedCardsFor(relatedBlockIds(article.sections),saved);
  return <PublicArticlePreview draft={{...article,author:authors.names[0]}} authorProfiles={authors.profiles} topicLabel={topicLabel} relatedCards={relatedCards} relatedBlocks={relatedBlocks}/>;
}
