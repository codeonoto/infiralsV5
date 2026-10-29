"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Scale the preview without reflowing the fixed 1080 × 1350 export canvas. */
export function PosterFrame({ children, className }: { children: ReactNode; className: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const resize = () => element.style.setProperty("--poster-scale", String(element.clientWidth / 1080));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame} className={className}>{children}</div>;
}
