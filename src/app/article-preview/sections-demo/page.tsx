import {notFound} from "next/navigation";
import {readArticleWorkspace} from "@/lib/admin/article-workspace";
import {relatedBlockIds} from "@/lib/admin/article-editor-model";
import {relatedCardsFor} from "@/lib/content/published-workspace";
import {readPublicAuthors} from "@/lib/content/author-profile-server";
import {PublicArticlePreview} from "@/components/admin/article-editor/public-preview";

// TEMPORARY demo-only preview page (file-backed demo workspace only). Deleted after the owner's check.
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!process.env.ARTICLE_WORKSPACE_DIRECTORY?.includes("article-editor-demo")) notFound();
  const saved = await readArticleWorkspace();
  const article = saved.articles.find(row => row.id === "local:sections-v2-demo") ?? saved.articles[0];
  if (!article) notFound();
  const authors = await readPublicAuthors([article.author]);
  const relatedCards = relatedCardsFor(article.relatedIds, saved);
  const relatedBlocks = relatedCardsFor(relatedBlockIds(article.sections), saved);
  return <PublicArticlePreview draft={{...article, author: authors.names[0]}} authorProfiles={authors.profiles} relatedCards={relatedCards} relatedBlocks={relatedBlocks} topicLabel="Games" />;
}
