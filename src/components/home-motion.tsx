"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPreference } from "@/lib/motion-preference";

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();

  useEffect(() => {
    const element = root.current;
    if (!enabled || !element) return;

    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia(element);
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-home-reveal]").forEach(heading => {
        gsap.from(heading, {
          y: 16,
          duration: 0.5,
          ease: "power2.out",
          immediateRender: false,
          scrollTrigger: { trigger: heading, start: "top 93%", once: true },
        });
      });
    });
    return () => motion.revert();
  }, [enabled]);

  return <div ref={root}>{children}</div>;
}
