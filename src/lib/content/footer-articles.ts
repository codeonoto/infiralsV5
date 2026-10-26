import "server-only";
import { blogPosts } from "@/content/blog";
import { publicContent } from "./registry";
import { filterContent, initialContentFilters } from "./discovery";

export type FooterArticleSection = {
  title: string;
  href: string;
  articles: { title: string; href: string }[];
};

// Project only public titles and paths across the client boundary.
export function footerArticleSections(): FooterArticleSection[] {
  const articles = (kind: "news" | "guide") =>
    filterContent(publicContent.cards(kind), initialContentFilters).slice(0, 3)
      .map(article => ({ title: article.shortTitle ?? article.title, href: article.path }));
  return [
    { title: "News", href: "/news", articles: articles("news") },
    { title: "Blogs", href: "/blog", articles: [...blogPosts]
      .sort((a, b) => Date.parse(b.published) - Date.parse(a.published) || a.slug.localeCompare(b.slug))
      .slice(0, 3).map(post => ({ title: post.title, href: `/blog/${post.slug}` })) },
    { title: "Guides", href: "/guides", articles: articles("guide") },
  ].filter(section => section.articles.length > 0);
}
