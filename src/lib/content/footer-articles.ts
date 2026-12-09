import "server-only";
import { publicWorkspace, workspaceCards, workspaceBlogs } from "./published-workspace";
import { filterContent, initialContentFilters } from "./discovery";

export type FooterArticleSection = {
  title: string;
  href: string;
  articles: { title: string; href: string }[];
};

// Project only public titles and paths across the client boundary.
export async function footerArticleSections(): Promise<FooterArticleSection[]> {
  const saved = await publicWorkspace();
  const articles = (kind: "news" | "guide") =>
    filterContent(workspaceCards(saved, kind), initialContentFilters).slice(0, 3)
      .map(article => ({ title: article.shortTitle ?? article.title, href: article.path }));
  return [
    { title: "News", href: "/news", articles: articles("news") },
    { title: "Blog", href: "/blog", articles: [...workspaceBlogs(saved)]
      .sort((a, b) => Date.parse(b.published) - Date.parse(a.published) || a.slug.localeCompare(b.slug))
      .slice(0, 3).map(post => ({ title: post.title, href: `/blog/${post.slug}` })) },
    { title: "Guides", href: "/guides", articles: articles("guide") },
  ].filter(section => section.articles.length > 0);
}
