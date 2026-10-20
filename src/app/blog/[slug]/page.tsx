import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { blogAuthor, blogPosts, blogReadingTime, getBlogPost, type BlogPost } from "@/content/blog";
import { CompanyMotion } from "@/components/company/company-motion";
import { BlogCard } from "@/components/blog/blog-card";
import { BlogParagraph } from "@/components/blog/blog-paragraph";
import { BlogShare } from "@/components/blog/blog-share";
import { BlogEntrance, BlogFigure } from "@/components/blog/blog-ui-motion";
import styles from "@/components/blog/blog.module.css";

export function generateStaticParams() { return blogPosts.map(post => ({slug:post.slug})); }
export const dynamicParams = false;
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return { title:post.title, description:post.excerpt, authors:[{name:blogAuthor.name}], alternates:{canonical:`/blog/${post.slug}`}, openGraph:{url:`/blog/${post.slug}`,siteName:"INFIRALS",type:"article",title:post.title,description:post.excerpt,publishedTime:post.published,authors:[blogAuthor.name],images:[{url:post.image,alt:post.imageAlt}]}, twitter:{card:"summary_large_image",title:post.title,description:post.excerpt,images:[post.image]} };
}
function Byline({post}: {post:BlogPost}) {
  return <div className={styles.byline}><div className={styles.author}><span className={styles.portraitCrop}><Image src="/assets/team/sblock-author-close.webp" alt={blogAuthor.name} width={400} height={445}/></span><div><strong>{post.author}</strong><small>{blogAuthor.alias} · Founder, INFIRALS</small></div></div><div className={styles.meta}><time dateTime={post.published}>09 OCT 2026</time><span>{blogReadingTime(post)} MIN READ</span></div><div className={styles.articleTags}><span className={styles.tag}><i aria-hidden="true"/>{post.topic}</span><span>{post.format}</span></div></div>;
}
function BackLink() { return <Link href="/blog" className={styles.allPosts}><ArrowLeftIcon size={16} aria-hidden="true"/>All posts</Link>; }

export default async function BlogArticlePage({params}: Props) {
  const {slug} = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();
  return <main id="main" className={styles.page} data-blog-page data-layout={post.layout}><CompanyMotion chapterScroll={.08} chapterScrub={true} pinUntilCovered>
    <header className={styles.splitHero} data-company-hero data-nav-tone="dark"><div className={styles.splitCopy}><BackLink/><h1 data-company-reveal>{post.title}</h1><Byline post={post}/></div><figure className={styles.splitImage}><Image src={post.image} alt={post.imageAlt} fill sizes="(max-width:760px) 100vw, 50vw" priority style={{objectPosition:post.layout === "bands" ? "50% 43%" : "center"}}/></figure></header>
    <div className={styles.readingChapter} data-about-chapter data-nav-tone="white">
    <article className={styles.articleBody} aria-label={post.title}>
      {post.sections.map(section => <section key={section.id} id={section.id} className={styles.section} data-surface={section.tone || "white"} data-nav-tone={section.tone === "dark" ? "dark" : "white"}><div className={styles.prose}><h2 data-company-reveal>{section.title}</h2>{section.paragraphs.map(paragraph => <BlogParagraph key={paragraph.text} paragraph={paragraph}/>)}{section.cards && <div className={styles.ideaGrid}>{section.cards.map(card => <div className={styles.idea} key={card.title}><h3>{card.title}</h3><p>{card.body}</p></div>)}</div>}</div>{section.image && <BlogFigure className={styles.articleFigure}><Image src={section.image.src} alt={section.image.alt} fill sizes="(max-width:960px) 100vw, 880px"/></BlogFigure>}</section>)}
      <section className={styles.sources} data-nav-tone="white"><div className={styles.prose}><h2>READING & SOURCES</h2><ol>{post.sources.map((source,index) => <li key={source.url} id={`source-${index+1}`}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ol></div></section>
    </article>
    <section className={styles.authorSection} data-nav-tone="white"><BlogEntrance className={styles.authorPanel}><span className={styles.portraitCrop}><Image src={blogAuthor.portrait} alt={blogAuthor.name} width={400} height={538}/></span><div><span className={styles.writtenBy}>WRITTEN BY</span><h2>{blogAuthor.name}</h2><p className={styles.authorRole}>{blogAuthor.alias} · {blogAuthor.role}</p><p>{blogAuthor.biography.introduction}</p><p>{blogAuthor.biography.chapters[2].text}</p><a href={blogAuthor.channel} target="_blank" rel="noopener noreferrer">Follow on YouTube</a></div></BlogEntrance><BlogShare slug={post.slug} title={post.title}/></section>
    <section className={styles.related} data-nav-tone="white"><h2>KEEP READING.</h2><div className={styles.grid}>{blogPosts.filter(other => other.slug !== post.slug).map(other => <BlogCard post={other} headingLevel={3} key={other.slug} animated/>)}</div></section>
    </div>
  </CompanyMotion></main>;
}
