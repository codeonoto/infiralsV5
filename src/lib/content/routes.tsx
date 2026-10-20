import "server-only";
import { notFound } from "next/navigation";
import { publicContent } from "./registry";
import { contentMetadata } from "./metadata";
import { topicLabels, type ContentKind, type ContentTopic } from "./types";
import { ContentArticle, ContentIndex } from "@/components/content/pages";
import { publicNewsDetails } from "@/components/content/news-details";
import { siteUrl } from "@/lib/metadata";

const rootPath = (kind: ContentKind) => kind === "guide" ? "/guides" : "/news";
export function indexMetadata(kind: ContentKind, topic?: string) {
  const path = `${rootPath(kind)}${topic ? `/${topic}` : ""}`;
  if (!publicContent.paths.includes(path)) notFound();
  const title = `${topic ? `${topicLabels[topic as ContentTopic]} ` : ""}${kind === "guide" ? "Guides" : "News"}`;
  return contentMetadata(path, title, kind === "guide" ? "Guides for Minecraft, gaming creators and esports." : "Gaming updates and selected esports reporting with source links.");
}
export function indexPage(kind: ContentKind, topic?: string) {
  indexMetadata(kind, topic);
  return <ContentIndex kind={kind} topic={topic as ContentTopic | undefined} cards={publicContent.cards(kind, topic)} newsAvailable={publicContent.navigation.news} />;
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
  const json = { "@context": "https://schema.org", "@type": article.kind === "guide" ? "Article" : "NewsArticle", url: siteUrl + article.path, mainEntityOfPage: siteUrl + article.path, headline: article.title, description: article.summary, datePublished: article.publishedAt, ...(article.updatedAt ? { dateModified: article.updatedAt } : {}), author: article.contributors.map(c => ({ "@type": "Person", name: c.name, ...(c.profile ? { url: c.profile } : {}) })), ...(article.hero ? { image: siteUrl + article.hero.src } : {}) };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} /><ContentArticle article={article} bodySlots={publicNewsDetails(article)} hideResultSummary={article.id === "N-ES-BMSD-2026"} breadcrumbs={publicContent.breadcrumbs(article)} /></>;
}
