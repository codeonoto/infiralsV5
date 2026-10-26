import { rupeshNewsSlots } from "@/components/content/rupesh-news-details";
import "server-only";
import { articleSchema, breadcrumbSchema, collectionSchema, serializeSchema } from "@/lib/seo";
import { notFound } from "next/navigation";
import { publicContent } from "./registry";
import { contentMetadata } from "./metadata";
import { contentIndexDescription } from "./index-seo";
import { topicLabels, type ContentKind, type ContentTopic } from "./types";
import { ContentArticle, ContentIndex } from "@/components/content/pages";
import { valorantBodySlots } from "@/components/content/valorant-body-details";
import { mw4BodySlots } from "@/components/content/mw4-body-details";
import { pmgoBodySlots } from "@/components/content/pmgo-body-details";
import { publicNewsDetails } from "@/components/content/news-details";

const rootPath = (kind: ContentKind) => kind === "guide" ? "/guides" : "/news";
export function indexMetadata(kind: ContentKind, topic?: string) {
  const path = `${rootPath(kind)}${topic ? `/${topic}` : ""}`;
  if (!publicContent.paths.includes(path)) notFound();
  const title = `${topic ? `${topicLabels[topic as ContentTopic]} ` : ""}${kind === "guide" ? "Guides" : "News"}`;
  return contentMetadata(path, title, contentIndexDescription(kind, topic as ContentTopic | undefined));
}
export function indexPage(kind: ContentKind, topic?: string) {
  const metadata = indexMetadata(kind, topic);
  const path = `${rootPath(kind)}${topic ? `/${topic}` : ""}`;
  const cards = publicContent.cards(kind, topic);
  const label = kind === "guide" ? "Guides" : "News";
  const breadcrumbs = [{ label: "Home", href: "/" }, { label, href: rootPath(kind) }, ...(topic ? [{ label: topicLabels[topic as ContentTopic], href: path }] : [])];
  const collection = collectionSchema({ path, name: String(metadata.title), description: String(metadata.description), items: cards });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([collection, breadcrumbSchema(breadcrumbs)]) }} /><ContentIndex kind={kind} topic={topic as ContentTopic | undefined} cards={cards} newsAvailable={publicContent.navigation.news} /></>;
}
export function articleMetadata(kind: ContentKind, topic: string, slug: string) {
  const article = publicContent.find(`${rootPath(kind)}/${topic}/${slug}`);
  if (!article) notFound();
  return contentMetadata(article.path, article.title, article.summary, article);
}
export function articlePage(kind: ContentKind, topic: string, slug: string) {
  const article = publicContent.find(`${rootPath(kind)}/${topic}/${slug}`);
  if (!article) notFound();
  // Structured data uses the same projected record as body/metadata, with no credentials inferred.
  const json = articleSchema({ type: article.kind === "guide" ? "Article" : "NewsArticle", path: article.path, title: article.title, description: article.summary, publishedAt: article.publishedAt, updatedAt: article.updatedAt, image: article.hero?.src, authors: article.contributors.map(c => ({ name: c.name, url: c.profile })) });
  const breadcrumbs = breadcrumbSchema([{ label: "Home", href: "/" }, ...publicContent.breadcrumbs(article)]);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([json, breadcrumbs]) }} /><ContentArticle article={article} presentation={(article.id === "N-MC-SNAPSHOT-20261023" || article.topic === "games" || article.topic === "valorant" || article.id.startsWith("N-ES-PMGO-")) ? "guide" : undefined} heroCreditMode={(article.topic === "games" || article.topic === "valorant" || article.id === "N-MC-SNAPSHOT-20261023" || article.id.startsWith("N-ES-PMGO-")) ? "info" : "caption"} bodySlots={["N-GAME-HUSH-20261023","N-MC-SNAPSHOT-20261023","N-GAME-MW4-LAUNCH-20261022"].includes(article.id) ? rupeshNewsSlots(article) : article.id === "N-GAME-VALORANT-RATING-20261023" ? valorantBodySlots(article) : article.id.startsWith("N-ES-PMGO-") ? pmgoBodySlots(article) : article.id === "N-GAME-MW4-LAUNCH-20261022" ? mw4BodySlots(article) : publicNewsDetails(article)} hideResultSummary={article.id === "N-ES-BMSD-2026"} breadcrumbs={publicContent.breadcrumbs(article)} /></>;
}
