"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { createContext, useContext, type ReactNode } from "react";
import { useMotionPreference } from "@/lib/motion-preference";

export const blogMotionTransition = { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const };

const BlogMotionContext = createContext(false);

export function useBlogMotionEnabled() { return useContext(BlogMotionContext); }

export function BlogMotionProvider({ children }: { children: ReactNode }) {
  // The shared preference already resolves reduced motion and explicit site choices.
  const enabled = useMotionPreference();
  return <BlogMotionContext.Provider value={enabled}><LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion={enabled ? "never" : "always"} transition={blogMotionTransition}>
      {children}
    </MotionConfig>
  </LazyMotion></BlogMotionContext.Provider>;
}

const entrance = { opacity: [0.85, 1], y: [14, 0] };
const viewport = { once: true, amount: 0.15 };

// Start fully readable in server HTML; only play a finite entrance in view.
// These shells never own the elements animated by CompanyMotion / GSAP.
export function BlogEntrance({ children, className, interactive = false }: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  const enabled = useBlogMotionEnabled();
  return <m.div className={className} initial={false}
    whileInView={enabled ? entrance : { opacity: 1, y: 0 }} viewport={viewport}
    whileTap={enabled && interactive ? { scale: 0.99 } : undefined}>
    {children}
  </m.div>;
}

export function BlogFigure({ children, className }: { children: ReactNode; className?: string }) {
  const enabled = useBlogMotionEnabled();
  return <m.figure className={className} initial={false}
    whileInView={enabled ? entrance : { opacity: 1, y: 0 }} viewport={viewport}>
    {children}
  </m.figure>;
}
