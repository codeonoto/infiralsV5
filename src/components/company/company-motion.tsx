"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPreference } from "@/lib/motion-preference";
import { saveRefreshLayout } from "@/lib/refresh-layout";

// About has enabled motion by request; the shared preference still serves other routes.
export function CompanyMotion({ children, chapterScroll, chapterScrub = 1.15, pinUntilCovered = false }: { children: ReactNode; chapterScroll?: number; chapterScrub?: number | boolean; pinUntilCovered?: boolean; forceMotion?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();
  useLayoutEffect(() => {
    const element = root.current;
    document.getElementById("infirals-refresh-layout")?.remove();
    // Full loads have the saved preference available before hydration.
    if (!element || (!enabled && document.documentElement.dataset.motion !== "on")) return;
    let disposed = false;
    let chapterTween: gsap.core.Tween | undefined;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      const hero = element.querySelector<HTMLElement>("[data-company-hero]");
      const chapter = element.querySelector<HTMLElement>("[data-about-chapter]");
      if (!hero || !chapter) return;
      ScrollTrigger.create({trigger:hero,start:"top top",end:() => `+=${pinUntilCovered ? chapter.offsetTop : hero.offsetHeight * .82}`,pin:true,pinSpacing:false,anticipatePin:1,invalidateOnRefresh:true});
      chapterTween = gsap.fromTo(chapter,{scale:.7,y:() => Math.min(innerHeight * .08,80),transformOrigin:"50% 0%"},{scale:1,y:0,ease:"none",onUpdate:() => window.dispatchEvent(new Event("infirals:surface")),scrollTrigger:{trigger:chapter,start:chapterScroll === undefined ? "top bottom" : () => chapter.offsetTop - innerHeight,end:chapterScroll === undefined ? "top 25%" : () => `+=${innerHeight * chapterScroll}`,scrub:chapterScrub,invalidateOnRefresh:true}});
      // Restored scroll must start at its current progress, not scrub from zero.
      chapterTween.progress(chapterTween.scrollTrigger?.progress ?? 0);
    }, element);
    const refresh = () => {
      ScrollTrigger.refresh();
      // Direct scrubbing returns 0 rather than a tween (xSkills/xStudios).
      const scrubTween = chapterTween?.scrollTrigger?.getTween();
      if (scrubTween) scrubTween.progress(1);
      chapterTween?.progress(chapterTween.scrollTrigger?.progress ?? 0);
    };
    window.addEventListener("pageshow", refresh);
    const saveLayout = () => saveRefreshLayout(element);
    window.addEventListener("pagehide", saveLayout);
    document.fonts.ready.then(() => { if (!disposed && element.isConnected) refresh(); });
    return () => { disposed = true; window.removeEventListener("pageshow", refresh); window.removeEventListener("pagehide", saveLayout); context.revert(); window.dispatchEvent(new Event("infirals:surface")); };
  }, [enabled, chapterScroll, chapterScrub, pinUntilCovered]);

  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    element.dataset.markerMotion = "on";
    const tweens: gsap.core.Tween[] = [];
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target as HTMLElement;
        tweens.push(gsap.fromTo(node, { y: 32 }, { y: 0, duration: .85, ease: "power3.out", clearProps: "transform" }));
        reveals.unobserve(node);
      }
    }, { threshold: .08 });
    const markers = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.marked = "true";
        markers.unobserve(entry.target);
      }
    }, { threshold: .65, rootMargin: "0px 0px -8% 0px" });
    const signatures = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.signed = "true";
        signatures.unobserve(entry.target);
      }
    }, {threshold:.5});
    element.querySelectorAll("[data-signature-reveal]").forEach(node => signatures.observe(node));
    element.querySelectorAll("[data-company-reveal]").forEach(node => reveals.observe(node));
    element.querySelectorAll(".marker-keyword").forEach(node => markers.observe(node));
    return () => {
      reveals.disconnect();
      markers.disconnect();
      signatures.disconnect();
      tweens.forEach(tween => tween.kill());
      element.querySelectorAll<HTMLElement>("[data-company-reveal]").forEach(node => node.style.removeProperty("transform"));
      delete element.dataset.markerMotion;
    };
  }, [enabled]);

  return <div ref={root} data-company-motion={enabled ? "on" : "off"}>{children}</div>;
}
