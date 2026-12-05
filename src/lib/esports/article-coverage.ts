import "server-only";
import { cache } from "react";
import { publicWorkspace, publishedCard } from "@/lib/content/published-workspace";
import type { Competition } from "./competition";
import { eventArticleNews } from "./article-coverage-model";

export const publicCoverageOptions = cache(async () => {
  const workspace = await publicWorkspace();
  return (workspace.published ?? []).map(row => publishedCard(row, workspace)).map(row => ({
    id: row.id, path: row.path, title: row.title, summary: row.summary, kind: row.kind, publishedAt: row.publishedAt,
  }));
});

export async function projectArticleCoverage(event: Pick<Competition, "id" | "name" | "articleLinks">) {
  if (!event.articleLinks?.length) return [];
  return eventArticleNews(event, await publicCoverageOptions());
}
