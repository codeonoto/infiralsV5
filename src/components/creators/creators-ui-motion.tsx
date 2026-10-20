"use client";

import { createContext, useContext, type ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, type HTMLMotionProps } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";
import { ArrowUpRightIcon } from "@phosphor-icons/react";

const MotionContext = createContext(false);
export const creatorsTransition = { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const };
const entrance = { opacity: [0.85, 1], y: [14, 0] };
const viewport = { once: true, amount: 0.12 };

export function useCreatorsMotion() { return useContext(MotionContext); }

export function CreatorsMotionProvider({ children }: { children: ReactNode }) {
  const enabled = useMotionPreference();
  return <MotionContext.Provider value={enabled}><LazyMotion features={domAnimation} strict>
    <MotionConfig transition={creatorsTransition} reducedMotion={enabled ? "never" : "always"}>
      {children}
    </MotionConfig>
  </LazyMotion></MotionContext.Provider>;
}

// Keep server content visible. Never wrap a lanyard or its coordinate ancestors.
export function CreatorsReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const enabled = useCreatorsMotion();
  return <m.div className={className} data-creators-reveal initial={false}
    whileInView={enabled ? entrance : { opacity: 1, y: 0 }} viewport={viewport}
    transition={{ ...creatorsTransition, delay: enabled ? delay : 0 }}>
    {children}
  </m.div>;
}

export function CreatorsSocialLink({ children, ...props }: Omit<HTMLMotionProps<"a">, "children"> & { children: ReactNode }) {
  const enabled = useCreatorsMotion();
  return <m.a {...props} initial={false} animate="rest" whileHover="hover" whileFocus="hover"
    whileTap={enabled ? { scale: 0.97 } : undefined}
    variants={{ rest: { backgroundColor: "#181818" }, hover: { backgroundColor: "#292929" } }}
    transition={{ ...creatorsTransition, duration: enabled ? 0.25 : 0 }}>
    {children}<m.span aria-hidden="true" style={{ display: "flex", marginLeft: "auto" }}
      variants={{ rest: { x: 0, y: 0 }, hover: { x: enabled ? 2 : 0, y: enabled ? -2 : 0 } }}>
      <ArrowUpRightIcon size={15} aria-hidden="true"/>
    </m.span>
  </m.a>;
}
