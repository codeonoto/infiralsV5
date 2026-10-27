"use client";

import { useEffect, useRef } from "react";
import s from "./workspace-default.module.css";

export function EsportsAccentBackground() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = layer.current;
    if (!element) return;
    let visible = true;
    const sync = () => { element.dataset.running = String(visible && !document.hidden); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);
  return <div ref={layer} className={s.ambient} data-esports-accent-background="true" data-running="false" aria-hidden="true"><span /><span /></div>;
}
