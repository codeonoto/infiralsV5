"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useMotionPreference } from "@/lib/motion-preference";

export function BlogMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    const tweens: gsap.core.Tween[] = [];
    element.dataset.markerMotion = "on";
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target as HTMLElement;
        if (node.classList.contains("marker-keyword")) node.dataset.marked = "true";
        else tweens.push(gsap.fromTo(node, { y:24 }, { y:0, duration:.8, ease:"power3.out", clearProps:"transform" }));
        observer.unobserve(node);
      }
    }, { threshold:.15 });
    element.querySelectorAll("[data-blog-reveal],.marker-keyword").forEach(node => observer.observe(node));
    return () => { observer.disconnect(); tweens.forEach(tween => tween.kill()); delete element.dataset.markerMotion; element.querySelectorAll<HTMLElement>("[data-blog-reveal]").forEach(node => node.style.removeProperty("transform")); };
  }, [enabled]);
  return <div ref={root}>{children}</div>;
}
