"use client";
import { useEffect, useRef, type ReactNode } from "react";
import s from "./rupesh-news-details.module.css";

/** Pause editorial motion outside the viewport and when the tab is hidden. */
export function ArticleVisual({ label, title, note, children }: { label: string; title: string; note?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let visible = false;
    const update = () => { node.dataset.active = String(visible && !document.hidden); };
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      update();
      if (visible) node.dataset.seen = "true";
    }, { threshold: 0.08 });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  return <figure ref={ref} className={s.visual} data-active="false" data-editorial-visual>
    <header className={s.visualHeader}><span className={s.eyebrow}><span className={s.statusDot} aria-hidden="true" />{label}</span><h3>{title}</h3></header>
    <div className={s.visualBody}>{children}</div>
    {note && <figcaption className={s.visualNote}>{note}</figcaption>}
  </figure>;
}
