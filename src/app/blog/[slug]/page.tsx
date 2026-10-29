import {articleRoomRecords} from "@/lib/admin/article-room";
import {publishedMetadata} from "@/lib/content/published-metadata";
import {publicWorkspace} from "@/lib/content/published-workspace";
import {PublishedArticlePage} from "@/components/content/published-article-page";
export const dynamic="force-dynamic";
import {readPublicAuthors} from "@/lib/content/author-profile-server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogAuthor, blogPosts, getBlogPost } from "@/content/blog";
import { siteUrl } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema, serializeSchema } from "@/lib/seo";
import { BlogArticle } from "@/components/blog/blog-pages";

export function generateStaticParams() { return blogPosts.map(post => ({slug:post.slug})); }
export const dynamicParams = true;
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const saved=await publicWorkspace(),published=saved.published?.find(row=>row.path===`/blog/${slug}`);
  if(published)return publishedMetadata(published,saved);
  const post = getBlogPost(slug);
  if (!post) return {};
  return { title:post.title, description:post.excerpt, authors:[{name:(await readPublicAuthors([post.author])).names[0]}], alternates:{canonical:`/blog/${post.slug}`}, openGraph:{url:`/blog/${post.slug}`,siteName:"INFIRALS",type:"article",title:post.title,description:post.excerpt,publishedTime:post.published,authors:(await readPublicAuthors([post.author])).names,images:[{url:`${siteUrl}/share/article/BLOG-${post.slug}?v=2`,width:1200,height:630,alt:post.title}]}, twitter:{card:"summary_large_image",title:post.title,description:post.excerpt,images:[`${siteUrl}/share/article/BLOG-${post.slug}?v=2`]} };
}

export default async function BlogArticlePage({params}: Props) {
  const {slug} = await params;
  const saved=await publicWorkspace(),published=saved.published?.find(row=>row.path===`/blog/${slug}`);
  if(published)return <PublishedArticlePage row={published} saved={saved}/>;
  const post = getBlogPost(slug);
  if (!post) notFound();
  const editor=articleRoomRecords().find(r=>r.id===`blog:${slug}`)?.editor;
  if(editor&&saved.topics.some(t=>t.kind==="blog"&&t.id===editor.topic))return <PublishedArticlePage row={{article:editor,path:`/blog/${slug}`,updatedAt:post.published}} saved={saved}/>;
  const authors=await readPublicAuthors([post.author]);
  const displayed={...post,author:authors.names[0],authorProfiles:authors.profiles};
  const schema = articleSchema({ type: "BlogPosting", path: `/blog/${post.slug}`, title: post.title, description: post.excerpt, publishedAt: post.published, image: post.image, authors: [{ name: displayed.author, ...(post.author===blogAuthor.name?{url:blogAuthor.channel}:{}) }] });
  const breadcrumbs = breadcrumbSchema([{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title, href: `/blog/${post.slug}` }]);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema([schema, breadcrumbs]) }} /><BlogArticle post={displayed} /></>;
}
