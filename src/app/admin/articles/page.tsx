import {publicWorkspace} from "@/lib/content/published-workspace";
import {readArticleWorkspaceFor} from "@/lib/admin/article-access";
import {managesAllGames} from "@/lib/esports/studio-permissions.mjs";
import {projectArticleWorkspace} from "@/lib/admin/article-workspace-projection";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {ArticleRoom} from "@/components/admin/article-room";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {adminOverview} from "@/lib/admin/overview";
import {articleRoomRecords,articleEditorCatalog} from "@/lib/admin/article-room";
import {articleStatistics} from "@/lib/admin/article-statistics";
import {articleMcpEnabled} from "@/lib/admin/article-mcp-credentials";
import {stagedEvent} from "@/lib/esports/staged-event-server";
import {absoluteSiteUrl} from "@/lib/seo";

export const metadata:Metadata={title:"Article Room · INFIRALS",robots:{index:false,follow:false}};

export default async function ArticleRoomPage({searchParams}:{searchParams:Promise<{section?:string;recap?:string}>}){
  const {section,recap}=await searchParams;
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))notFound();
  const [saved,publicSaved,event]=await Promise.all([readArticleWorkspaceFor(identity),publicWorkspace(),
    typeof recap==="string"&&/^\/esports\/[a-z0-9-]+\/events\/[a-z0-9-]+$/.test(recap)?stagedEvent(recap,false):null]);
  const articles=articleRoomRecords().filter(row=>managesAllGames(identity.role)||saved.owners?.[row.id]===identity.actor);
  const relatedArticles=projectArticleWorkspace(articleRoomRecords().filter(row=>row.path),articleEditorCatalog().topics,{articles:(publicSaved.published??[]).map(row=>row.article),published:publicSaved.published,topics:publicSaved.topics}).records;
  const [data,statistics]=await Promise.all([adminOverview(true),articleStatistics(projectArticleWorkspace(articles,articleEditorCatalog().topics,saved).records)]);
  const showMcpConnection=identity.role==="owner"&&articleMcpEnabled()&&!!process.env.ARTICLE_DATABASE_URL;
  return <ArticleRoom initialSection={section==="creator"?"creator":"overview"} initialWorkspace={saved} articles={articles} data={data} catalog={articleEditorCatalog()} statistics={statistics} actor={identity.actor} relatedArticles={relatedArticles} showMcpConnection={showMcpConnection}
    recap={event?.kind==="publication"?{name:event.competition.published.name,url:absoluteSiteUrl(event.path)}:undefined}/>;
}
