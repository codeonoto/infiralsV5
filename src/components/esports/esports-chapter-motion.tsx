"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPreference } from "@/lib/motion-preference";

export function EsportsChapterMotion({ children, className }: { children: ReactNode; className: string }) {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotionPreference();

  useEffect(() => {
    const chapter = root.current;
    const nav = chapter?.querySelector<HTMLElement>('nav[aria-label="Esports chapters"]');
    const sidebar = nav?.parentElement;
    const join = chapter?.querySelector<HTMLElement>("#join-esports");
    if (!chapter || !nav || !sidebar || !join) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    let disposed = false;
    media.add({ desktop: "(min-width: 701px)", mobile: "(max-width: 700px)" }, context => {
      const desktop = context.conditions?.desktop;
      const target = desktop ? nav : sidebar;
      const chapterTop = () => chapter.getBoundingClientRect().top + window.scrollY;
      const release = () => chapterTop() + join.offsetTop + join.offsetHeight * .1 - window.innerHeight;
      const distance = () => target.offsetHeight + (desktop ? 126 : document.querySelector("header")?.getBoundingClientRect().height || 82);
      // Native sticky owns layout; only the exit translation follows the CTA.
      gsap.fromTo(target, { y: 0 }, {
        y: () => -distance(), ease: "none",
        scrollTrigger: {
          trigger: join,
          // Layout offsets avoid the chapter's temporary entrance scale.
          start: release,
          end: () => release() + distance(),
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });
    document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
    return () => { disposed = true; media.revert(); };
  }, []);

  useEffect(() => {
    const chapter = root.current;
    if (!chapter || !motion) return;
    gsap.registerPlugin(ScrollTrigger);
    let disposed = false;
    let visible = false;
    const reveals: gsap.core.Tween[] = [];
    const context = gsap.context(() => {
      gsap.fromTo(chapter, { scale: .7, transformOrigin: "50% 0%" }, {
        scale: 1, ease: "none",
        onUpdate: () => window.dispatchEvent(new Event("infirals:surface")),
        scrollTrigger: { trigger: chapter, start: "top bottom", end: "top 92%", scrub: true, invalidateOnRefresh: true },
      });
    }, chapter);
    const revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveals.push(gsap.fromTo(entry.target, { y: 32 }, { y: 0, duration: .85, ease: "power3.out", clearProps: "transform" }));
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: .08 });
    const markerObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.marked = "true";
        markerObserver.unobserve(entry.target);
      }
    }, { threshold: .65, rootMargin: "0px 0px -8% 0px" });
    chapter.querySelectorAll("[data-company-reveal]").forEach(node => revealObserver.observe(node));
    chapter.querySelectorAll(".marker-keyword").forEach(node => markerObserver.observe(node));
    const syncVisibility = () => {
      const paused = document.hidden || !visible;
      reveals.forEach(tween => tween.paused(paused));
      if (!paused) ScrollTrigger.update();
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    visibilityObserver.observe(chapter);
    document.addEventListener("visibilitychange", syncVisibility);
    document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
    return () => {
      disposed = true;
      revealObserver.disconnect();
      markerObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
      reveals.forEach(tween => tween.kill());
      chapter.querySelectorAll<HTMLElement>("[data-company-reveal]").forEach(node => node.style.removeProperty("transform"));
      context.revert();
      window.dispatchEvent(new Event("infirals:surface"));
    };
  }, [motion]);

  return <div ref={root} id="next-move" className={className} data-nav-tone="white" data-about-chapter data-marker-motion={motion ? "on" : "off"} data-chapter-motion={motion ? "on" : "off"}>{children}</div>;
}
