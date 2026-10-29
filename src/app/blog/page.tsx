import {publicWorkspace,workspaceBlogs} from "@/lib/content/published-workspace";
export const dynamic="force-dynamic";
import type { Metadata } from "next";
import { searchPageMetadata } from "@/lib/metadata";
import { BlogListing } from "@/components/blog/blog-pages";

import { breadcrumbSchema, collectionSchema, serializeSchema } from "@/lib/seo";
export const metadata: Metadata = searchPageMetadata("/blog");
export default async function BlogPage() {
  const blogPosts=workspaceBlogs(await publicWorkspace());
  const collection = collectionSchema({ path: "/blog", name: String(metadata.title), description: String(metadata.description), items: blogPosts.map(post => ({ path: `/blog/${post.slug}`, title: post.title })) });
  const breadcrumbs = breadcrumbSchema([{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }]);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([collection, breadcrumbs]) }} /><BlogListing posts={blogPosts}/></>;
}
