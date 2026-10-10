"use client";

import { useState } from "react";
import { LinkedinLogoIcon, LinkIcon, XLogoIcon } from "@phosphor-icons/react";
import styles from "./blog.module.css";

export function BlogShare({ slug, title }: { slug: string; title: string }) {
  const [message, setMessage] = useState("");
  const url = `https://infirals.in/blog/${slug}`;
  async function copyLink() {
    try { await navigator.clipboard.writeText(url); setMessage("Link copied"); }
    catch { setMessage("Copy this link from your address bar"); }
  }
  return <div className={styles.share}><p>Share this post</p><div>
    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><LinkedinLogoIcon size={30} weight="fill"/></a>
    <button type="button" aria-label="Copy article link" onClick={copyLink}><LinkIcon size={30}/></button>
    <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><XLogoIcon size={28}/></a>
  </div><span role="status" aria-live="polite">{message}</span></div>;
}
