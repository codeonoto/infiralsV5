import Image from "next/image";
import Link from "next/link";
import { Nunito_Sans } from "next/font/google";
import { ArrowDownIcon, BookOpenIcon } from "@phosphor-icons/react/dist/ssr";
import { blogPosts, blogReadingTime, type BlogPost } from "@/content/blog";
import { blogTheme } from "@/lib/content/blog-theme";
import { formatContentDate } from "@/lib/content/format";
import { BlogCatalog } from "./blog-catalog";
import { BlogCard } from "./blog-card";
import { BlogParagraph } from "./blog-paragraph";
import { ArticleText } from "../content/article-text";
import { ArticleActions } from "../content/article-actions";
import { GuideContents } from "../dev/content-c1/guide-contents";
import base from "../ui/page-design.module.css";
import frame from "../dev/content-c1/content-prototype.module.css";
import h from "../dev/content-c1/guides-home.module.css";
import g from "../dev/content-c1/guide-article.module.css";
import c from "../content/content.module.css";
import theme from "../content/themes.module.css";
import s from "./blog-guide.module.css";

const font = Nunito_Sans({ subsets: ["latin"], variable: "--font-guide", display: "swap" });
function BlogFrame({ children, topic }: { children: React.ReactNode; topic: string }) {
  return <main id="main" className={base.page + " " + frame.page + " " + frame.guidePage + " " + c.content + " " + theme.theme + " " + s.page + " " + font.variable} data-topic={topic} data-blog-page><div className={frame.shell}>{children}</div></main>;
}
export function BlogListing() {
  return <BlogFrame topic="blog"><div className={h.home + " " + c.indexTheme + " " + s.listing}>
    <header className={h.hero}><div className={h.heroInner}><div className={h.heroCopy}><span className={h.eyebrow}><BookOpenIcon size={17} aria-hidden="true" />The INFIRALS blog</span><p className={h.heroKicker}>Thoughts on play and the people behind it.</p><h1>Find your<br />next <span>read.</span></h1><div className={h.actions}><a className={h.primary} href="#blog-library">Browse articles<span><ArrowDownIcon size={18} aria-hidden="true" /></span></a></div></div>
      <div className={h.heroCards} aria-hidden="true"><div className={h.orbit} />{blogPosts.slice(0, 3).map((post, index) => <div key={post.slug} className={h.floatingCard + " " + c.floatingTopic + " " + theme.theme} data-topic={blogTheme(post.topic)} data-card={["creator", "esports", "minecraft"][index]}><div>{post.topic}</div><strong>{post.title}</strong><span className={h.floatingTag}>{post.format}</span><span className={h.floatingFooter}>From the INFIRALS blog</span></div>)}</div>
    </div></header><BlogCatalog />
  </div></BlogFrame>;
}
export function BlogArticle({ post }: { post: BlogPost }) {
  const related = blogPosts.filter(other => other.slug !== post.slug);
  const entries = [...post.sections.map(section => ({ id: section.id, title: section.title })), { id: "sources", title: "Reading & sources" }];
  return <BlogFrame topic={blogTheme(post.topic)}><div className={g.guide + " " + c.articleTheme + " " + s.article}>
    <div className={g.hero + " " + s.cover}><Image src={post.image} alt={post.imageAlt} width={1600} height={900} priority sizes="100vw" /></div>
    <div className={g.articleWorld}><div className={g.reading}>
      <header className={g.header}><nav className={g.breadcrumb} aria-label="Breadcrumb"><Link href="/blog">Blog</Link><span aria-hidden="true">/</span><span aria-current="page">{post.title}</span></nav><span className={g.chapter}>{post.topic} · {post.format}</span><h1>{post.title}</h1><p className={g.lead}>{post.excerpt}</p><dl className={g.meta + " " + c.byline}><div><dt>By</dt><dd>{post.author}</dd></div><div><dt>Published</dt><dd><time dateTime={post.published}>{formatContentDate(post.published)}</time></dd></div><div><dt>Read time</dt><dd>{blogReadingTime(post)} min</dd></div></dl></header>
      <GuideContents entries={entries} className={c.articleToc} />
      <article className={frame.prose + " " + g.body + " " + c.readingBody} aria-label={post.title}>
        {post.sections.map(section => <section key={section.id} id={section.id}><h2>{section.title}</h2>{section.paragraphs.map(paragraph => <BlogParagraph key={paragraph.text} paragraph={paragraph} />)}{section.cards && <div className={s.ideas}>{section.cards.map(card => <div key={card.title}><h3>{card.title}</h3><p><ArticleText text={card.body} /></p></div>)}</div>}{section.image && <figure className={s.figure}><Image src={section.image.src} alt={section.image.alt} width={1200} height={800} sizes="(max-width:1023px) 100vw, 700px" /></figure>}</section>)}
        <section id="sources"><h2>Reading &amp; sources</h2><ol className={c.sourceList}>{post.sources.map((source, index) => <li key={source.url} id={"source-" + (index + 1)}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ol></section>
        <ArticleActions articleId={"BLOG-" + post.slug} title={post.title} path={"/blog/" + post.slug} />
      </article>
      {related.length > 0 && <aside className={g.next + " " + s.next} aria-label="Keep reading"><h2>Keep reading</h2>{related.map(other => <BlogCard key={other.slug} post={other} />)}</aside>}
    </div></div>
  </div></BlogFrame>;
}
