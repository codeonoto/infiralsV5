import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";
import { searchPages } from "@/content/search";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...searchPages.map(page => page.href), "/store", "/about", "/careers", "/privacy", "/terms"];
  return [
    ...paths.map(path => ({ url: `${siteUrl}${path}`, priority: path === "" ? 1 : 0.7 })),
    ...blogPosts.map(post => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published })),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
}
