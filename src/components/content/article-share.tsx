"use client";

import { useId, useRef, useState } from "react";
import { LinkIcon } from "@phosphor-icons/react";
import { InstagramLogoIcon, LinkedinLogoIcon, XLogoIcon } from "@/components/brand-icons";
import { notify } from "@/components/ui/site-toaster";
import s from "./article-share.module.css";

export function ArticleShare({ articleId, title, url,preview=false }: { articleId: string; title: string; url: string;preview?:boolean }) {
  const label = useId();
  const [busy, setBusy] = useState(false);
  const storyFile = useRef<Promise<File> | null>(null);
  const storyUrl = "/share/article/" + encodeURIComponent(articleId) + "?v=2&format=story";
  function prepareStory() {
    return storyFile.current ??= fetch(storyUrl).then(async response => {
      if (!response.ok || !response.headers.get("Content-Type")?.includes("image/png")) throw new Error("Story card unavailable");
      return new File([await response.blob()], articleId + "-story.png", { type: "image/png" });
    }).catch(error => { storyFile.current = null; throw error; });
  }
  async function downloadStory() {
    const link = document.createElement("a"); link.href = storyUrl + "&download=1"; link.download = articleId + "-story.png"; document.body.append(link); link.click(); link.remove();
    let copied = false; try { await navigator.clipboard.writeText(url); copied = true; } catch { /* The card download works without clipboard permission. */ }
    notify.info(copied ? "Story card downloaded. Add it in Instagram and paste the copied article link." : "Story card downloaded. Add it in Instagram and use the article URL for your link.", { id: "article-share" });
  }
  async function shareStory() {
    if (busy||preview) return;
    setBusy(true);
    try {
      const file = await prepareStory();
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title }); }
        catch (error) { if (error instanceof Error && error.name === "AbortError") throw error; await downloadStory(); }
      } else {
        await downloadStory();
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) notify.error("Could not share the story card. Please try again.", { id: "article-share" });
    } finally { setBusy(false); }
  }
  async function copyLink() {
    if(preview)return;
    try { await navigator.clipboard.writeText(url); notify.success("Link copied.", { id: "article-share" }); }
    catch { notify.error("Copy this link from your address bar.", { id: "article-share" }); }
  }
  return <section className={s.share} aria-labelledby={label} data-preview={preview||undefined}><h2 id={label}>Share this post</h2><div className={s.controls}>
    <button type="button" aria-label="Copy article link" disabled={preview} onClick={() => void copyLink()}><span><LinkIcon size={19} aria-hidden="true" /></span></button>
    <button type="button" aria-label="Share card for Instagram Stories" disabled={busy||preview} onPointerEnter={() => { if(!preview)void prepareStory().catch(() => {}); }} onFocus={() => { if(!preview)void prepareStory().catch(() => {}); }} onClick={() => void shareStory()}><span><InstagramLogoIcon size={19} aria-hidden="true" /></span></button>
    {preview?<><button disabled aria-label="Share on LinkedIn"><span><LinkedinLogoIcon size={19} aria-hidden="true"/></span></button><button disabled aria-label="Share on X"><span><XLogoIcon size={18} aria-hidden="true"/></span></button></>:<><a href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><span><LinkedinLogoIcon size={19} aria-hidden="true" /></span></a><a href={"https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(title)} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><span><XLogoIcon size={18} aria-hidden="true" /></span></a></>}
  </div>{preview&&<p className={s.previewNote}>Sharing is available after publication.</p>}</section>;
}
