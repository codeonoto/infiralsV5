import { shareIcon, siteUrl } from "./metadata";

type Breadcrumb = { label: string; href: string };
type ArticleInput = {
  type: "BlogPosting" | "Article" | "NewsArticle";
  path: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string | null;
  image?: string | null;
  authors: { name: string; url?: string | null }[];
};

export function absoluteSiteUrl(path: string) {
  return new URL(path, siteUrl).href;
}

export function breadcrumbSchema(items: Breadcrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: absoluteSiteUrl(item.href),
    })),
  };
}

export function articleSchema(article: ArticleInput) {
  const url = absoluteSiteUrl(article.path);
  return {
    "@context": "https://schema.org",
    "@type": article.type,
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    inLanguage: "en",
    author: article.authors.map(author => ({
      "@type": "Person",
      name: author.name,
      ...(author.url ? { url: absoluteSiteUrl(author.url) } : {}),
    })),
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "INFIRALS",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: absoluteSiteUrl(shareIcon) },
    },
    ...(article.image ? { image: [absoluteSiteUrl(article.image)] } : {}),
  };
}

export function serializeSchema(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
