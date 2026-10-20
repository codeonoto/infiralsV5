"use client";

import { useState } from "react";
import { m } from "motion/react";
import { useBlogMotionEnabled } from "./blog-ui-motion";
import { LinkIcon } from "@phosphor-icons/react";
import { LinkedinLogoIcon, XLogoIcon } from "@/components/brand-icons";
import styles from "./blog.module.css";

export function BlogShare({ slug, title }: { slug: string; title: string }) {
  const enabled = useBlogMotionEnabled();
  const feedback = { whileHover: enabled ? { y: -3 } : undefined, whileTap: enabled ? { scale: 0.94 } : undefined, transition: { duration: 0.18 } };
  const [message, setMessage] = useState("");
  const url = `https://infirals.in/blog/${slug}`;
  async function copyLink() {
    try { await navigator.clipboard.writeText(url); setMessage("Link copied"); }
    catch { setMessage("Copy this link from your address bar"); }
  }
  return <div className={styles.share}><p>Share this post</p><div>
    <m.a {...feedback} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><LinkedinLogoIcon size={30} weight="fill"/></m.a>
    <m.button {...feedback} type="button" aria-label="Copy article link" onClick={copyLink}><LinkIcon size={30}/></m.button>
    <m.a {...feedback} href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><XLogoIcon size={28}/></m.a>
  </div><span role="status" aria-live="polite">{message}</span></div>;
}
