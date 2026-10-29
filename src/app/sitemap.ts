import {publicWorkspace} from "@/lib/content/published-workspace";
export const dynamic="force-dynamic";
import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";
import { searchPages } from "@/content/search";
import { publicContent } from "@/lib/content/registry";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const saved=await publicWorkspace();
  const paths = ["", ...searchPages.map(page => page.href), "/store", "/about", "/careers", "/privacy", "/terms"];
  const baseline:MetadataRoute.Sitemap = [
    ...publicContent.paths.map(path => ({ url: `${siteUrl}${path}`, ...(publicContent.find(path) ? { lastModified: publicContent.find(path)!.updatedAt ?? publicContent.find(path)!.publishedAt } : {}) })),
    ...paths.map(path => ({ url: `${siteUrl}${path}`, priority: path === "" ? 1 : 0.7 })),
    ...blogPosts.map(post => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published })),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
  const unique=new Map(baseline.map(entry=>[entry.url,entry]));
  for(const row of saved.published??[]){
    unique.set(siteUrl+row.path,{url:siteUrl+row.path,lastModified:row.updatedAt,...(row.article.banner?{images:[siteUrl+row.article.banner.src]}:{})});
    const root=row.article.kind==="blog"?"/blog":row.article.kind==="guide"?"/guides":"/news";
    for(const category of [root,...(row.article.kind==="blog"?[]:[row.path.split("/").slice(0,-1).join("/")])])if(!unique.has(siteUrl+category))unique.set(siteUrl+category,{url:siteUrl+category});
  }
  return [...unique.values()];
}
