import {articleRoomRecords} from "../admin/article-room";
import {publishedMetadata} from "./published-metadata";
import {publicWorkspace,workspaceCards} from "./published-workspace";
import {PublishedArticlePage} from "@/components/content/published-article-page";
import { readPublicAuthors } from "./author-profile-server";
import { rupeshNewsSlots } from "@/components/content/rupesh-news-details";
import "server-only";
import { articleSchema, breadcrumbSchema, collectionSchema, serializeSchema } from "@/lib/seo";
import { notFound } from "next/navigation";
import { publicContent } from "./registry";
import { contentMetadata } from "./metadata";
import { contentIndexDescription } from "./index-seo";
import { topicLabels, type ContentKind, type ContentTopic, type PublicArticle } from "./types";
import { ContentArticle, ContentIndex } from "@/components/content/pages";
import { valorantBodySlots } from "@/components/content/valorant-body-details";
import { mw4BodySlots } from "@/components/content/mw4-body-details";
import { pmgoBodySlots } from "@/components/content/pmgo-body-details";
import { publicNewsDetails } from "@/components/content/news-details";

const rootPath = (kind: ContentKind) => kind === "guide" ? "/guides" : "/news";
export async function indexMetadata(kind: ContentKind, topic?: string) {
  const path = `${rootPath(kind)}${topic ? `/${topic}` : ""}`;
  if (topic && !workspaceCards(await publicWorkspace(),kind,topic).length) notFound();
  const title = `${topic ? `${(await publicWorkspace()).topics.find(row=>row.id===topic&&row.kind===kind)?.label??topicLabels[topic as ContentTopic]??topic} ` : ""}${kind === "guide" ? "Guides" : "News"}`;
  return contentMetadata(path, title, contentIndexDescription(kind, topic as ContentTopic | undefined));
}
export async function indexPage(kind: ContentKind, topic?: string) {
  const metadata = await indexMetadata(kind, topic);
  const path = `${rootPath(kind)}${topic ? `/${topic}` : ""}`;
  const cards = workspaceCards(await publicWorkspace(),kind,topic);
  const label = kind === "guide" ? "Guides" : "News";
  const breadcrumbs = [{ label: "Home", href: "/" }, { label, href: rootPath(kind) }, ...(topic ? [{ label: topicLabels[topic as ContentTopic], href: path }] : [])];
  const collection = collectionSchema({ path, name: String(metadata.title), description: String(metadata.description), items: cards });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([collection, breadcrumbSchema(breadcrumbs)]) }} /><ContentIndex kind={kind} topic={topic as ContentTopic | undefined} cards={cards} newsAvailable={publicContent.navigation.news} /></>;
}
export async function articleMetadata(kind: ContentKind, topic: string, slug: string) {
  const path=`${rootPath(kind)}/${topic}/${slug}`,saved=await publicWorkspace(),published=saved.published?.find(row=>row.path===path);
  if(published)return publishedMetadata(published,saved);
  const article = publicContent.find(path);
  if (!article) notFound();
  return contentMetadata(article.path, article.title, article.summary, article);
}
export function articleRenderOptions(article:PublicArticle){
  return {presentation:((article.id === "N-MC-SNAPSHOT-20261023" || article.topic === "games" || article.topic === "valorant" || article.id.startsWith("N-ES-PMGO-")) ? "guide" : undefined) as "guide"|undefined,heroCreditMode:"info" as const,bodySlots:["N-GAME-HUSH-20261023","N-MC-SNAPSHOT-20261023","N-GAME-MW4-LAUNCH-20261022"].includes(article.id) ? rupeshNewsSlots(article) : article.id === "N-GAME-VALORANT-RATING-20261023" ? valorantBodySlots(article) : article.id.startsWith("N-ES-PMGO-") ? pmgoBodySlots(article) : article.id === "N-GAME-MW4-LAUNCH-20261022" ? mw4BodySlots(article) : publicNewsDetails(article),hideResultSummary:article.id === "N-ES-BMSD-2026"};
}
export async function articlePage(kind: ContentKind, topic: string, slug: string) {
  const path=`${rootPath(kind)}/${topic}/${slug}`,saved=await publicWorkspace(),published=saved.published?.find(row=>row.path===path);
  if(published)return <PublishedArticlePage row={published} saved={saved}/>;
  const article = publicContent.find(path);
  if (!article) notFound();
  const editedTopic=saved.topics.find(t=>t.kind===kind&&t.id===article.topic),editor=articleRoomRecords().find(r=>r.id===article.id)?.editor;
  if(editedTopic&&editor)return <PublishedArticlePage row={{article:editor,path:article.path,updatedAt:article.updatedAt??article.publishedAt}} saved={saved}/>;
  const authors=await readPublicAuthors(article.contributors.map(person=>person.name));
  const displayed={...article,authorProfiles:authors.profiles,contributors:article.contributors.map((person,index)=>({...person,name:authors.names[index]}))};
  // Structured data uses the same projected record as body/metadata, with no credentials inferred.
  const json = articleSchema({ type: article.kind === "guide" ? "Article" : "NewsArticle", path: article.path, title: article.title, description: article.summary, publishedAt: article.publishedAt, updatedAt: article.updatedAt, image: article.hero?.src, authors: displayed.contributors.map(c => ({ name: c.name, url: c.profile })) });
  const breadcrumbs = breadcrumbSchema([{ label: "Home", href: "/" }, ...publicContent.breadcrumbs(article)]);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([json, breadcrumbs]) }} /><ContentArticle article={displayed} {...articleRenderOptions(article)} breadcrumbs={publicContent.breadcrumbs(article)} /></>;
}
