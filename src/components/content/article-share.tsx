"use client";

import { useId } from "react";
import { LinkIcon } from "@phosphor-icons/react";
import { LinkedinLogoIcon, XLogoIcon } from "@/components/brand-icons";
import { notify } from "@/components/ui/site-toaster";
import s from "./article-share.module.css";

export function ArticleShare({ title, url }: { title: string; url: string }) {
  const label = useId();
  async function copyLink() {
    try { await navigator.clipboard.writeText(url); notify.success("Link copied.", { id: "article-share" }); }
    catch { notify.error("Copy this link from your address bar.", { id: "article-share" }); }
  }
  return <section className={s.share} aria-labelledby={label}><h2 id={label}>Share this post</h2><div className={s.controls}>
    <button type="button" aria-label="Copy article link" onClick={() => void copyLink()}><span><LinkIcon size={19} aria-hidden="true" /></span></button>
    <a href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><span><LinkedinLogoIcon size={19} aria-hidden="true" /></span></a>
    <a href={"https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(title)} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><span><XLogoIcon size={18} aria-hidden="true" /></span></a>
  </div></section>;
}
