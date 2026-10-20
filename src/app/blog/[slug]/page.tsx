import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogAuthor, blogPosts, getBlogPost } from "@/content/blog";
import { siteUrl } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema, serializeSchema } from "@/lib/seo";
import { BlogArticle } from "@/components/blog/blog-pages";

export function generateStaticParams() { return blogPosts.map(post => ({slug:post.slug})); }
export const dynamicParams = false;
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return { title:post.title, description:post.excerpt, authors:[{name:blogAuthor.name}], alternates:{canonical:`/blog/${post.slug}`}, openGraph:{url:`/blog/${post.slug}`,siteName:"INFIRALS",type:"article",title:post.title,description:post.excerpt,publishedTime:post.published,authors:[blogAuthor.name],images:[{url:`${siteUrl}/share/article/BLOG-${post.slug}?v=2`,width:1200,height:630,alt:post.title}]}, twitter:{card:"summary_large_image",title:post.title,description:post.excerpt,images:[`${siteUrl}/share/article/BLOG-${post.slug}?v=2`]} };
}

export default async function BlogArticlePage({params}: Props) {
  const {slug} = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();
  const schema = articleSchema({ type: "BlogPosting", path: `/blog/${post.slug}`, title: post.title, description: post.excerpt, publishedAt: post.published, image: post.image, authors: [{ name: post.author, url: blogAuthor.channel }] });
  const breadcrumbs = breadcrumbSchema([{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title, href: `/blog/${post.slug}` }]);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([schema, breadcrumbs]) }} /><BlogArticle post={post} /></>;
}
