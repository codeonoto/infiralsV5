import {publicWorkspace} from "@/lib/content/published-workspace";
import {publicationDates} from "@/lib/content/published-metadata";
export const dynamic="force-dynamic";
import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";
import { searchPages } from "@/content/search";
import { primaryNavigation } from "@/content/site";
import { publicContent } from "@/lib/content/registry";

function sitemapImage(src?: string): string[] | undefined {
  if (!src) return;
  try {
    const image = new URL(src, siteUrl);
    if (image.origin === siteUrl && !image.username && !image.password && !image.search && !image.hash &&
      /^\/(article-media|assets|images)\//.test(image.pathname)) return [image.href];
  } catch {
    // Ignore a cover reference that cannot resolve to a public site image.
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const saved=await publicWorkspace();
  const paths = new Set(["/", ...primaryNavigation.map(page => page.href), ...searchPages.map(page => page.href),
    "/esports/about", "/store", "/about", "/careers", "/privacy", "/terms"]);
  const baseline:MetadataRoute.Sitemap = [
    ...Array.from(paths, path => ({ url: `${siteUrl}${path}` })),
    ...publicContent.paths.map(path => ({ url: `${siteUrl}${path}`, ...(publicContent.find(path) ? { lastModified: publicContent.find(path)!.updatedAt ?? publicContent.find(path)!.publishedAt } : {}) })),
    ...blogPosts.map(post => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published })),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
  const unique=new Map(baseline.map(entry=>[entry.url,entry]));
  for(const row of saved.published??[]){
    const dates=publicationDates(row);
    const images=sitemapImage(row.article.banner?.src);
    unique.set(siteUrl+row.path,{url:siteUrl+row.path,lastModified:dates.updatedAt??dates.publishedAt,...(images?{images}:{})});
    const root=row.article.kind==="blog"?"/blog":row.article.kind==="guide"?"/guides":"/news";
    for(const category of [root,...(row.article.kind==="blog"?[]:[row.path.split("/").slice(0,-1).join("/")])])if(!unique.has(siteUrl+category))unique.set(siteUrl+category,{url:siteUrl+category});
  }
  return [...unique.values()];
}
