import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";
import { searchPages } from "@/content/search";
import { publicContent } from "@/lib/content/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...searchPages.map(page => page.href), "/store", "/about", "/careers", "/privacy", "/terms"];
  return [
    ...publicContent.paths.map(path => ({ url: `${siteUrl}${path}`, ...(publicContent.find(path) ? { lastModified: publicContent.find(path)!.updatedAt ?? publicContent.find(path)!.publishedAt } : {}) })),
    ...paths.map(path => ({ url: `${siteUrl}${path}`, priority: path === "" ? 1 : 0.7 })),
    ...blogPosts.map(post => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published })),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
}
