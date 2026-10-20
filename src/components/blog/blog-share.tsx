"use client";

import { LinkIcon } from "@phosphor-icons/react";
import { LinkedinLogoIcon, XLogoIcon } from "@/components/brand-icons";
import { notify } from "@/components/ui/site-toaster";
import s from "./blog-guide.module.css";

export function BlogShare({ slug, title }: { slug: string; title: string }) {
  const url = "https://infirals.in/blog/" + slug;
  async function copyLink() {
    try { await navigator.clipboard.writeText(url); notify.success("Link copied.", { id: "blog-share-" + slug }); }
    catch { notify.error("Copy this link from your address bar.", { id: "blog-share-" + slug }); }
  }
  return <div className={s.share}><p>Share this post</p><div>
    <a href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><LinkedinLogoIcon size={22} aria-hidden="true" /></a>
    <button type="button" aria-label="Copy article link" onClick={() => void copyLink()}><LinkIcon size={22} aria-hidden="true" /></button>
    <a href={"https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(title)} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><XLogoIcon size={20} aria-hidden="true" /></a>
  </div></div>;
}
