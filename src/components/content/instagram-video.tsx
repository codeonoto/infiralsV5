"use client";

import { useState } from "react";
import { PlayIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import c from "./content.module.css";

const postUrl = "https://www.instagram.com/p/DerTjuwDIyH/";
export function InstagramVideo() {
  const [loaded, setLoaded] = useState(false);
  return <div className={c.instagramVideo}>
    <div className={c.videoBar}><span>OFFICIAL TEASER</span><span>KRAFTON INDIA ESPORTS</span></div>
    {loaded ? <iframe src={postUrl + "embed/"} title="KRAFTON India Esports: BMIC 2026 teaser" loading="lazy" allow="encrypted-media; fullscreen" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" /> : <div className={c.videoIntro}><span className={c.videoPlay} aria-hidden="true"><PlayIcon size={28} weight="fill" /></span><h3>BMIC 2026 is coming</h3><p>India, South Korea and Japan. Watch KRAFTON&apos;s teaser.</p><button className={c.readLink} type="button" onClick={() => setLoaded(true)}>Play BMIC teaser <span className={c.actionIcon}><PlayIcon size={15} weight="fill" aria-hidden="true" /></span></button></div>}
    <p className={c.videoOriginal}><a href={postUrl} target="_blank" rel="noopener noreferrer">Open the official video on Instagram <ArrowUpRightIcon size={15} aria-hidden="true" /></a></p>
  </div>;
}
