"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";

export function HeroGlow() {
  const root = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 65, damping: 24 });
  const y = useSpring(pointerY, { stiffness: 65, damping: 24 });
  const greenX = useTransform(x, (value) => value * -.7);
  const greenY = useTransform(y, (value) => value * -.5);
  const yellowOpacity = useTransform(x, [-36, 0, 36], [.5, .7, .9]);
  const greenOpacity = useTransform(x, [-36, 0, 36], [.9, .7, .5]);

  useEffect(() => {
    const hero = root.current?.closest<HTMLElement>(".home-hero");
    if (!hero || !enabled) return;
    let visible = false;
    const reset = () => { pointerX.set(0); pointerY.set(0); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) reset();
    });
    observer.observe(hero);
    const move = (event: PointerEvent) => {
      if (!visible || document.hidden || event.pointerType !== "mouse") return;
      const bounds = hero.getBoundingClientRect();
      pointerX.set(((event.clientX - bounds.left) / bounds.width - .5) * 72);
      pointerY.set(((event.clientY - bounds.top) / bounds.height - .5) * 48);
    };
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", reset);
    return () => {
      observer.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [enabled, pointerX, pointerY]);

  return <div ref={root} className="hero-ambient-glow" aria-hidden="true">
    <motion.span className="hero-glow-yellow" style={{ x, y, opacity: yellowOpacity }} />
    <motion.span className="hero-glow-green" style={{ x: greenX, y: greenY, opacity: greenOpacity }} />
  </div>;
}
