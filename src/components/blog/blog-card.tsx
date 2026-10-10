"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { setRadialFillOrigin } from "@/components/radial-fill";
import { blogReadingTime, type BlogPost } from "@/content/blog";
import styles from "./blog.module.css";

export function BlogCard({ post, headingLevel = 2, showImage = true }: { post: BlogPost; headingLevel?: 2 | 3; showImage?: boolean }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return <Link className={styles.card} href={`/blog/${post.slug}`} onPointerEnter={setRadialFillOrigin}>
    {showImage && <div className={styles.cardImage}><Image src={post.image} alt={post.imageAlt} fill sizes="(max-width:760px) 100vw, 45vw"/></div>}
    <div className={styles.cardCopy}>
      <span className={styles.tag}><i aria-hidden="true"/>{post.topic}</span>
      <Heading>{post.title}</Heading><p>{post.excerpt}</p>
      <div className={styles.cardFoot}><span><time dateTime={post.published}>09 OCT 2026</time> · {blogReadingTime(post)} MIN READ</span><span className={styles.arrow} aria-hidden="true"><span className={styles.arrowTrack}><ArrowUpRightIcon size={24}/><ArrowUpRightIcon size={24}/></span></span></div>
    </div>
  </Link>;
}
