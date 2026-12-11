import type { MetadataRoute } from "next";
import { escapeXml } from "./xml";

export const sitemapGroups = ["pages", "guides", "esports", "news-archive", "blog"] as const;
export type SitemapGroup = typeof sitemapGroups[number];
export type NewsSitemapEntry = { url: string; title: string; publishedAt: string };

const xmlDeclaration = '<?xml version="1.0" encoding="UTF-8"?>';
const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const imageNamespace = "http://www.google.com/schemas/sitemap-image/1.1";
const newsNamespace = "http://www.google.com/schemas/sitemap-news/0.9";
const newsWindowMs = 48 * 60 * 60 * 1000;

export function sitemapGroup(url: string): SitemapGroup {
  const [, section] = new URL(url).pathname.split("/");
  if (section === "news") return "news-archive";
  if (section === "guides" || section === "esports" || section === "blog") return section;
  return "pages";
}

export function freshNews(entries: NewsSitemapEntry[], now = Date.now()) {
  return entries
    .map(entry => ({ entry, published: Date.parse(entry.publishedAt) }))
    .filter(({ entry, published }) => entry.title.trim() && published > now - newsWindowMs && published <= now)
    .sort((a, b) => b.published - a.published)
    .slice(0, 1000)
    .map(({ entry, published }) => ({ ...entry, publishedAt: new Date(published).toISOString() }));
}

export function sitemapIndexXml(urls: string[]) {
  return [
    xmlDeclaration,
    `<sitemapindex xmlns="${sitemapNamespace}">`,
    ...urls.map(url => `  <sitemap><loc>${escapeXml(url)}</loc></sitemap>`),
    "</sitemapindex>",
  ].join("\n");
}

export function pageSitemapXml(entries: MetadataRoute.Sitemap) {
  return [
    xmlDeclaration,
    `<urlset xmlns="${sitemapNamespace}" xmlns:image="${imageNamespace}">`,
    ...entries.map(entry => {
      const lastModified = entry.lastModified instanceof Date ? entry.lastModified.toISOString() : entry.lastModified;
      return [
        "  <url>",
        `    <loc>${escapeXml(entry.url)}</loc>`,
        ...(lastModified ? [`    <lastmod>${escapeXml(lastModified)}</lastmod>`] : []),
        ...(entry.images ?? []).map(image => `    <image:image><image:loc>${escapeXml(image)}</image:loc></image:image>`),
        "  </url>",
      ].join("\n");
    }),
    "</urlset>",
  ].join("\n");
}

export function newsSitemapXml(entries: NewsSitemapEntry[]) {
  return [
    xmlDeclaration,
    `<urlset xmlns="${sitemapNamespace}" xmlns:news="${newsNamespace}">`,
    ...entries.map(entry => [
      "  <url>",
      `    <loc>${escapeXml(entry.url)}</loc>`,
      "    <news:news>",
      "      <news:publication><news:name>INFIRALS</news:name><news:language>en</news:language></news:publication>",
      `      <news:publication_date>${escapeXml(entry.publishedAt)}</news:publication_date>`,
      `      <news:title>${escapeXml(entry.title)}</news:title>`,
      "    </news:news>",
      "  </url>",
    ].join("\n")),
    "</urlset>",
  ].join("\n");
}
