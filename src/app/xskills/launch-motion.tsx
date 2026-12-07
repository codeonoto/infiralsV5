"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function LaunchMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scope = root.current;
    if (!scope) return;

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(scope);

    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from("[data-launch-stamp]", { y: -18, rotation: -6, scale: 0.97, duration: 0.62, clearProps: "transform" })
        .from("[data-launch-print]", { y: 26, rotation: 4, opacity: 0.6, duration: 0.68, stagger: 0.1, clearProps: "transform,opacity" }, 0.13)
        .from("[data-launch-underline]", { scaleX: 0, duration: 0.5, clearProps: "transform" }, 0.31);

      for (const item of scope.querySelectorAll("[data-launch-reveal]")) {
        gsap.from(item, {
          y: 22,
          opacity: 0.78,
          duration: 0.62,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: item, start: "clamp(top 94%)", once: true },
        });
      }
    });

    media.add("(min-width: 1000px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const masthead = scope.querySelector("[data-launch-masthead]");
      if (!masthead) return;

      gsap.to("[data-launch-drift]", {
        y: (index) => index === 0 ? -30 : 24,
        ease: "none",
        scrollTrigger: { trigger: masthead, start: "clamp(top top)", end: "bottom top", scrub: 0.55 },
      });
    });

    return () => media.revert();
  }, []);

  return <div ref={root}>{children}</div>;
}
