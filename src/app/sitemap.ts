import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/realms", "/creators", "/esports", "/xstudios", "/xskills", "/store", "/about", "/blog", "/careers", "/privacy"];
  return [
    ...paths.map(path => ({ url: `${siteUrl}${path}`, priority: path === "" ? 1 : 0.7 })),
    ...blogPosts.map(post => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published })),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
}
