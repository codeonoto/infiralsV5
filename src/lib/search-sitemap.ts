import { publicContent } from "@/lib/content/registry";
import { publicationDates } from "@/lib/content/published-metadata";
import { publicWorkspace } from "@/lib/content/published-workspace";
import { siteUrl } from "@/lib/metadata";
import sitemap from "@/lib/search-sitemap-inventory";
import {
  freshNews,
  newsSitemapXml,
  pageSitemapXml,
  sitemapGroups,
  sitemapIndexXml,
  type NewsSitemapEntry,
  type SitemapGroup,
} from "@/lib/search-sitemap-xml";

async function recentEditorialNews() {
  const workspace = await publicWorkspace();
  const byPath = new Map<string, NewsSitemapEntry>();

  for (const article of publicContent.list("news")) {
    byPath.set(article.path, { url: siteUrl + article.path, title: article.title, publishedAt: article.publishedAt });
  }

  for (const row of workspace.published ?? []) {
    if (row.article.kind !== "news") continue;
    // An editor can update the published path of a bundled article.
    if (row.native?.content) byPath.delete(row.native.content.path);
    if (!/^\/news\/[^/]+\/[^/]+$/.test(row.path)) continue;
    byPath.set(row.path, { url: siteUrl + row.path, title: row.article.title, publishedAt: publicationDates(row).publishedAt });
  }

  return freshNews([...byPath.values()]);
}

function xmlResponse(xml: string) {
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
}

export async function sitemapIndexResponse() {
  const urls = sitemapGroups.map(group => `${siteUrl}/sitemap-${group}.xml`);
  const news = await recentEditorialNews().catch(error => {
    console.error("Unable to read recent articles for the sitemap index", error);
    return [];
  });
  if (news.length > 0) urls.push(`${siteUrl}/sitemap-news.xml`);
  return xmlResponse(sitemapIndexXml(urls));
}

export async function pageSitemapResponse(group: SitemapGroup) {
  return xmlResponse(pageSitemapXml(await sitemap(group)));
}

export async function newsSitemapResponse() {
  return xmlResponse(newsSitemapXml(await recentEditorialNews()));
}
