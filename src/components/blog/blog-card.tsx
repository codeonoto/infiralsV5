"use client";
import type {CSSProperties} from "react";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { blogReadingTime, type BlogPost } from "@/content/blog";
import { blogTheme } from "@/lib/content/blog-theme";
import { formatContentDate } from "@/lib/content/format";
import h from "../dev/content-c1/guides-home.module.css";
import c from "../content/content.module.css";
import theme from "../content/themes.module.css";
import s from "./blog-guide.module.css";

export function BlogCard({ post, headingLevel = 3, showImage = true }: { post: BlogPost; headingLevel?: 2 | 3; showImage?: boolean; animated?: boolean }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return <article className={h.card + " " + c.topicCard + " " + theme.theme + " " + s.card} data-topic={blogTheme(post.topic)} style={post.accent?{"--content-custom-accent":post.accent,"--content-accent":`var(--content-custom-resolved,${post.accent})`,"--article-color":post.accent} as CSSProperties:undefined}>
    <div className={h.cardBand}><span>{post.topic}</span><span>{post.format}</span></div>
    <div className={h.cardFace}>{showImage && <Link className={s.cardImage} href={"/blog/" + post.slug} aria-label={"Read: " + post.title} tabIndex={-1}><Image src={post.image} alt={post.imageAlt} width={960} height={640} sizes="(max-width:700px) 100vw, (max-width:1000px) 50vw, 33vw" style={post.imageStyle} unoptimized /></Link>}
      <div className={h.cardCopy}><Heading><Link href={"/blog/" + post.slug}>{post.title}</Link></Heading><p>{post.excerpt}</p></div>
    </div>
    <div className={h.cardFooter}><span><time dateTime={post.published}>{formatContentDate(post.published)}</time> · {blogReadingTime(post)} min read</span><Link className={c.readLink} href={"/blog/" + post.slug} aria-label={"Read: " + post.title}>Read <span className={c.actionIcon}><ArrowRightIcon size={16} aria-hidden="true" /></span></Link></div>
  </article>;
}
