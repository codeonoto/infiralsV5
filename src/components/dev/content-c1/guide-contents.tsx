"use client";

import { useEffect, useRef, useState } from "react";
import g from "./guide-article.module.css";

type Entry = { id: string; title: string; shortTitle?: string; briefTitle?: string };

export function activeContentsIndex(tops: number[], anchor = 135) {
  let index = -1;
  // Native anchor scrolling can land on a fractional CSS pixel above 135.
  for (let i = 0; i < tops.length; i++) if (tops[i] <= anchor + 1) index = i;
  return index;
}

export function GuideContents({ entries, className = "" }: { entries: Entry[]; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>();

  useEffect(() => {
    const sections = entries.map(entry => document.getElementById(entry.id)).filter((element): element is HTMLElement => !!element);
    if (!sections.length) return;
    let frame = 0;
    let selected: string | null | undefined = null;
    const update = () => {
      frame = 0;
      // Match the sections' scroll margin, including the first anchor destination.
      const anchor = 135;
      const rects = sections.map(section => section.getBoundingClientRect());
      const index = activeContentsIndex(rects.map(rect => rect.top), anchor);
      const links = track.current?.querySelectorAll("a");
      const element = track.current;
      const bounds = element?.getBoundingClientRect();
      if (!element || !bounds || !links?.length || !bounds.height) return;
      let marker = 4;
      const nextActive = sections[index]?.id;
      if (index >= 0) {
        const current = rects[index];
        const end = rects[index + 1]?.top ?? current.bottom;
        const fraction = Math.min(1, Math.max(0, (anchor - current.top) / Math.max(1, end - current.top)));
        // Use row starts, not centers: hero and step 1 share the same starting
        // point, and each section fills its entire row without a boundary jump.
        const rowStart = links[index].getBoundingClientRect().top - bounds.top + 4;
        const nextStart = links[index + 1] ? links[index + 1].getBoundingClientRect().top - bounds.top + 4 : bounds.height - 4;
        marker = rowStart + fraction * (nextStart - rowStart);
      }
      const progress = Math.min(1, Math.max(0, (marker - 4) / Math.max(1, bounds.height - 8)));
      // Scroll already provides the animation. Commit both transforms in the
      // same frame, without a second CSS tween or a React render per pixel.
      element.style.setProperty("--contents-marker", `${marker - 4}px`);
      element.style.setProperty("--contents-progress", String(progress));
      element.dataset.progress = progress.toFixed(3);
      if (selected !== nextActive) {
        selected = nextActive;
        setActive(nextActive);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    const article = sections[0].closest("article");
    if (article) observer.observe(article);
    if (track.current) observer.observe(track.current);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("hashchange", schedule);
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [entries]);

  return <details className={`${g.toc} ${className}`} open>
    <summary>On this page</summary>
    <nav aria-label="On this page">
      <div className={g.contentsTrack} ref={track} data-progress="0.000">
        <span className={g.contentsRail} aria-hidden="true"><span className={g.contentsProgress} /></span>
        <span className={g.contentsMarker} data-active={!!active} aria-hidden="true" />
        <ol>{entries.map(entry => { const label = entry.shortTitle ?? entry.briefTitle; return <li key={entry.id}><a href={`#${entry.id}`} data-compact={entry.shortTitle ? "true" : undefined} data-brief={entry.briefTitle ? "true" : undefined} title={label ? entry.title : undefined} aria-label={label ? entry.title : undefined} aria-current={active === entry.id ? "location" : undefined}>{label ?? entry.title}</a></li>; })}</ol>
      </div>
    </nav>
  </details>;
}
