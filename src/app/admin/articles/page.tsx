import {publicWorkspace} from "@/lib/content/published-workspace";
import {projectArticleWorkspace} from "@/lib/admin/article-workspace-projection";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {ArticleRoom} from "@/components/admin/article-room";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {adminOverview} from "@/lib/admin/overview";
import {articleRoomRecords,articleEditorCatalog} from "@/lib/admin/article-room";
import {articleStatistics} from "@/lib/admin/article-statistics";

export const metadata:Metadata={title:"Article Room · INFIRALS",robots:{index:false,follow:false}};

export default async function ArticleRoomPage(){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))notFound();
  const articles=articleRoomRecords();
  const saved=await publicWorkspace();
  const [data,statistics]=await Promise.all([adminOverview(),articleStatistics(projectArticleWorkspace(articles,articleEditorCatalog().topics,saved).records)]);
  return <ArticleRoom articles={articles} data={data} catalog={articleEditorCatalog()} statistics={statistics}/>;
}
