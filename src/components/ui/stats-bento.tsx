"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import type { PageCreator } from "@/content/creators-page";
import styles from "./stats-bento.module.css";

export type ChannelStats = { subscribers: string | null; uploads: string | null; views?: string; highest?: { id: string; title: string; views: string; type: string }; liveUploads?: number; catalogComplete?: boolean; catalogSize?: number; checkedAt: string; live: boolean };
export function StatsBento({ creator, compact: compactLayout = false }: { creator: PageCreator; compact?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<ChannelStats | null>(creator.apiSnapshot ? { ...creator.apiSnapshot, live: false } : null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    let visible = false;
    let disposed = false;
    let updated = 0;
    const refresh = async () => {
      clearTimeout(timer);
      if (disposed || !visible || document.hidden) return;
      if (Date.now() - updated >= 3_600_000) {
        controller?.abort(); controller = new AbortController();
        try {
          const res = await fetch(`/api/creators/${creator.id}/stats`, { signal: controller.signal });
          if (res.ok) { const data = await res.json(); if (!disposed && data.live) setStats(data); }
          updated = Date.now();
        } catch { /* The verified static snapshot stays available on network failure. */ }
      }
      if (!disposed && visible && !document.hidden) timer = setTimeout(refresh, 3_600_000);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) void refresh(); else { clearTimeout(timer); controller?.abort(); } });
    if (root.current) observer.observe(root.current);
    const onVisibility = () => { if (document.hidden) { clearTimeout(timer); controller?.abort(); } else void refresh(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { disposed = true; clearTimeout(timer); controller?.abort(); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [creator.id]);
  const snapshot = creator.snapshot;
  const highest = stats?.highest || snapshot?.highestSample;
  const subscribers = stats?.subscribers ?? snapshot?.subscribers ?? creator.subscriberCount ?? "N/A";
  const uploads = stats?.uploads ?? snapshot?.uploads;
  const compact = (value: string) => /^\d+$/.test(value) ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value)) : value;
  return <div ref={root} className={`${styles.wrap} ${compactLayout ? styles.compact : styles.compactBelowLaptop}`}>
    <div className={styles.caption}><span>CHANNEL IN NUMBERS</span><span>{stats?.live ? "LIVE SYNC" : "VERIFIED SNAPSHOT"}</span></div>
    <div className={styles.grid} aria-label={`${creator.name} channel statistics`}>
      <div className={styles.primary}><span className={styles.label}>Subscribers</span><p className={styles.big}>{compact(subscribers)}</p><span className={styles.primaryFoot}>People following the channel.</span></div>
      <div className={styles.views}><span className={styles.label}>Channel views</span><p>{stats?.views ? compact(stats.views) : "N/A"}</p><span className={styles.detail}>Across public uploads</span></div>
      <div className={styles.highest}><span className={styles.label}>{stats?.catalogComplete ? "Most watched" : "Top in sample"}</span>{highest ? <a aria-label={`Watch ${highest.title} on YouTube`} href={`https://www.youtube.com/watch?v=${highest.id}`} target="_blank" rel="noopener noreferrer"><strong>{compact(highest.views.replace(/ views$/, ""))}</strong><ArrowUpRightIcon size={20} aria-hidden="true" /><span className={styles.videoTitle}><span className={styles.videoTitleText}>{highest.title}</span></span></a> : <p>N/A</p>}</div>
      <div className={styles.uploads}><span className={styles.label}>Uploads</span><p>{uploads || "N/A"}</p><span className={styles.detail}>{stats?.liveUploads ?? "N/A"} live / premiere · all formats included</span></div>
    </div>
  </div>;
}
export default StatsBento;
