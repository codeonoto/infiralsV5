"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";

// Reserve the longest label's width so fading text cannot move nearby controls.
export function AuthFadeText({ texts, value, className = "" }: { texts: string[]; value: string; className?: string }) {
  const animate = useMotionPreference();
  const longest = texts.reduce((a, b) => a.length >= b.length ? a : b, value);
  return <span className={`accounts-fade-text relative inline-block ${className}`} aria-label={value}>
    <span aria-hidden="true" className="invisible inline-block">{longest}</span>
    <AnimatePresence initial={false}>
      <motion.span key={value} aria-hidden="true" className="absolute inset-0"
        initial={{ opacity: animate ? 0 : 1 }}
        animate={{ opacity: 1, transition: { duration: animate ? .22 : 0, ease: [.22, 1, .36, 1] } }}
        exit={{ opacity: 0, transition: { duration: animate ? .16 : 0, ease: [.4, 0, 1, 1] } }}>{value}</motion.span>
    </AnimatePresence>
  </span>;
}
