"use client";

import Image from "next/image";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { setRadialFillOrigin } from "@/components/radial-fill";
import { blogReadingTime, type BlogPost } from "@/content/blog";
import { BlogEntrance, blogMotionTransition, useBlogMotionEnabled } from "./blog-ui-motion";
import styles from "./blog.module.css";

const MotionLink = m.create(Link);

function AnimatedBlogCard({ post, headingLevel, showImage }: { post: BlogPost; headingLevel: 2 | 3; showImage: boolean }) {
  const enabled = useBlogMotionEnabled();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const fillTransition = { ...blogMotionTransition, duration: enabled ? 0.6 : 0 };
  return <BlogEntrance className={styles.cardShell} interactive>
    <MotionLink className={styles.card} data-motion-card="true" href={`/blog/${post.slug}`}
      onPointerEnter={setRadialFillOrigin} initial="rest" animate="rest" whileHover="hover" whileFocus="hover">
      <m.span className={styles.hoverFill} aria-hidden="true" style={{ x: "-50%", y: "-50%" }}
        variants={{ rest: { scale: 0 }, hover: { scale: 1 } }} transition={fillTransition}/>
      {showImage && <div className={styles.cardImage}>
        <m.div className={styles.imageMotion} variants={{ rest: { scale: 1 }, hover: { scale: enabled ? 1.035 : 1 } }}
          transition={{ ...blogMotionTransition, duration: enabled ? 0.8 : 0 }}>
          <Image src={post.image} alt={post.imageAlt} fill sizes="(max-width:760px) 100vw, 45vw"/>
        </m.div>
      </div>}
      <div className={styles.cardCopy}>
        <span className={styles.tag}><i aria-hidden="true"/>{post.topic}</span>
        <Heading>{post.title}</Heading><p>{post.excerpt}</p>
        <div className={styles.cardFoot}><span><time dateTime={post.published}>09 OCT 2026</time> · {blogReadingTime(post)} MIN READ</span>
          <span className={styles.arrow} aria-hidden="true"><m.span className={styles.arrowTrack}
            variants={{ rest: { y: 0 }, hover: { y: enabled ? -34 : 0 } }} transition={fillTransition}>
            <ArrowUpRightIcon size={24}/><ArrowUpRightIcon size={24}/>
          </m.span></span>
        </div>
      </div>
    </MotionLink>
  </BlogEntrance>;
}

export function BlogCard({ post, headingLevel = 2, showImage = true, animated = false }: { post: BlogPost; headingLevel?: 2 | 3; showImage?: boolean; animated?: boolean }) {
  if (animated) return <AnimatedBlogCard post={post} headingLevel={headingLevel} showImage={showImage}/>;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const card = <Link className={styles.card} href={`/blog/${post.slug}`} onPointerEnter={setRadialFillOrigin}>
    {showImage && <div className={styles.cardImage}><Image src={post.image} alt={post.imageAlt} fill sizes="(max-width:760px) 100vw, 45vw"/></div>}
    <div className={styles.cardCopy}>
      <span className={styles.tag}><i aria-hidden="true"/>{post.topic}</span>
      <Heading>{post.title}</Heading><p>{post.excerpt}</p>
      <div className={styles.cardFoot}><span><time dateTime={post.published}>09 OCT 2026</time> · {blogReadingTime(post)} MIN READ</span><span className={styles.arrow} aria-hidden="true"><span className={styles.arrowTrack}><ArrowUpRightIcon size={24}/><ArrowUpRightIcon size={24}/></span></span></div>
    </div>
  </Link>;
  return card;
}
