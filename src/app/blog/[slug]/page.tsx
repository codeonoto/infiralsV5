import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogAuthor, blogPosts, getBlogPost } from "@/content/blog";
import { siteUrl } from "@/lib/metadata";
import { BlogArticle } from "@/components/blog/blog-pages";

export function generateStaticParams() { return blogPosts.map(post => ({slug:post.slug})); }
export const dynamicParams = false;
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return { title:post.title, description:post.excerpt, authors:[{name:blogAuthor.name}], alternates:{canonical:`/blog/${post.slug}`}, openGraph:{url:`/blog/${post.slug}`,siteName:"INFIRALS",type:"article",title:post.title,description:post.excerpt,publishedTime:post.published,authors:[blogAuthor.name],images:[{url:`${siteUrl}/share/article/BLOG-${post.slug}`,width:1200,height:630,alt:post.title}]}, twitter:{card:"summary_large_image",title:post.title,description:post.excerpt,images:[`${siteUrl}/share/article/BLOG-${post.slug}`]} };
}

export default async function BlogArticlePage({params}: Props) {
  const {slug} = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();
  return <BlogArticle post={post} />;
}
