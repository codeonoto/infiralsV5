import type { Competition } from "./competition";
import { esportsIsoDay } from "./date-time";
import type { EventNewsEntry } from "./types";

export type CoverageArticle = { id: string; path: string; title: string; summary: string; kind: string; publishedAt: string };

export function eventArticleNews(event: Pick<Competition, "id" | "name" | "articleLinks">, articles: CoverageArticle[]): EventNewsEntry[] {
  const options = new Map(articles.map(card => [card.id, card]));
  return (event.articleLinks ?? []).flatMap(link => {
    const article = options.get(link.id);
    if (!article) return [];
    return [{
      id: `article:${article.id}`, title: article.title, summary: article.summary, articlePath: article.path,
      category: article.kind === "news" ? "Articles" : article.kind === "guide" ? "Guides" : "Blogs",
      eventId: event.id, eventName: event.name,
      publishedOn: esportsIsoDay(article.publishedAt), displayAt: article.publishedAt, verifiedOn: link.verifiedOn ?? "",
      sources: [],
    }];
  });
}
