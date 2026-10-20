"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { useMotionPreference } from "@/lib/motion-preference";

interface MorphingTextProps {
  texts: string[];
  className?: string;
  active?: boolean;
  pauseOnScroll?: boolean;
  holdDuration?: number;
  morphDuration?: number;
  value?: string;
}

export function MorphingText({ texts, className, active = true, pauseOnScroll = false, holdDuration = .5, morphDuration = 1.5, value }: MorphingTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const previousValue = useRef(value ?? texts[0]);
  const filterId = `text-threshold-${useId().replace(/:/g, "")}`;
  const motion = useMotionPreference();

  useEffect(() => {
    const element = root.current;
    const layers = element?.querySelectorAll<HTMLElement>("[data-morph-layer]");
    if (!element || !layers || !texts.length) return;
    const [first, second] = layers;
    const composite = first.parentElement;
    if (value !== undefined) {
      const from = previousValue.current;
      previousValue.current = value;
      let frame = 0;
      const settle = () => {
        cancelAnimationFrame(frame);
        if (composite) composite.style.filter = "none";
        first.textContent = value;
        second.textContent = value;
        first.style.filter = second.style.filter = "none";
        first.style.opacity = "1";
        second.style.opacity = "0";
        element.dataset.animationActive = "false";
      };
      if (!motion || !active || from === value || document.hidden) { settle(); return; }
      first.textContent = from;
      second.textContent = value;
      element.dataset.animationActive = "true";
      let start: number | undefined;
      const animate = (time: number) => {
        start ??= time;
        const fraction = Math.min((time - start) / (Math.max(.01, morphDuration) * 1000), 1);
        if (fraction === 1) { settle(); return; }
        if (composite) composite.style.filter = `url(#${filterId}) blur(0.6px)`;
        first.style.filter = `blur(${Math.min(8 / Math.max(1 - fraction, .001) - 8, 100)}px)`;
        first.style.opacity = String(Math.pow(1 - fraction, .4));
        second.style.filter = `blur(${Math.min(8 / Math.max(fraction, .001) - 8, 100)}px)`;
        second.style.opacity = String(Math.pow(fraction, .4));
        frame = requestAnimationFrame(animate);
      };
      const hide = () => { if (document.hidden) settle(); };
      document.addEventListener("visibilitychange", hide);
      frame = requestAnimationFrame(animate);
      return () => { settle(); document.removeEventListener("visibilitychange", hide); };
    }
    let index = 0;
    let elapsed = 0;
    let lastTime: number | null = null;
    let frame = 0;
    let running = false;
    const cooldownTime = Math.max(0, holdDuration);
    const morphTime = Math.max(.01, morphDuration);
    const settle = () => {
      if (composite) composite.style.filter = "none";
      first.textContent = texts[index % texts.length];
      second.textContent = texts[(index + 1) % texts.length];
      first.style.filter = second.style.filter = "none";
      first.style.opacity = "1";
      second.style.opacity = "0";
    };
    const animate = (time: number) => {
      if (!running) return;
      if (lastTime !== null) elapsed += Math.min((time - lastTime) / 1000, .1);
      lastTime = time;
      if (elapsed >= cooldownTime + morphTime) {
        index = (index + 1) % texts.length;
        elapsed -= cooldownTime + morphTime;
        settle();
      }
      if (elapsed > cooldownTime) {
        if (composite) composite.style.filter = `url(#${filterId}) blur(0.6px)`;
        const fraction = Math.min((elapsed - cooldownTime) / morphTime, 1);
        first.style.filter = `blur(${Math.min(8 / Math.max(1 - fraction, .001) - 8, 100)}px)`;
        first.style.opacity = String(Math.pow(1 - fraction, .4));
        second.style.filter = `blur(${Math.min(8 / Math.max(fraction, .001) - 8, 100)}px)`;
        second.style.opacity = String(Math.pow(fraction, .4));
      }
      frame = requestAnimationFrame(animate);
    };
    const sync = () => {
      const shouldRun = active && motion && texts.length > 1 && !document.hidden && (!pauseOnScroll || window.scrollY <= 1);
      if (shouldRun === running) return;
      running = shouldRun;
      element.dataset.animationActive = String(running);
      if (running) {
        lastTime = null;
        frame = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(frame);
        if (elapsed > cooldownTime) index = (index + 1) % texts.length;
        elapsed = 0;
        settle();
      }
    };
    settle();
    element.dataset.animationActive = "false";
    document.addEventListener("visibilitychange", sync);
    if (pauseOnScroll) window.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      if (pauseOnScroll) window.removeEventListener("scroll", sync);
    };
  }, [texts, active, pauseOnScroll, motion, holdDuration, morphDuration, filterId, value]);

  if (!texts.length) return null;
  const longest = texts.reduce((a, b) => a.length >= b.length ? a : b);
  return <span ref={root} className={cn("relative inline-block text-center", className)} aria-label={value ?? texts[0]}>
    <span aria-hidden="true" className="invisible inline-block">{longest}</span>
    <span aria-hidden="true" className="absolute inset-0" style={{ filter: motion ? `url(#${filterId}) blur(0.6px)` : "none" }}>
      <span data-morph-layer className="absolute inset-x-0 top-0 inline-block w-full">{value ?? texts[0]}</span>
      <span data-morph-layer className="absolute inset-x-0 top-0 inline-block w-full" style={{ opacity: 0 }}>{value ?? texts[1] ?? texts[0]}</span>
    </span>
    <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none"><defs><filter id={filterId} x="-20%" y="-60%" width="140%" height="220%" colorInterpolationFilters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" /></filter></defs></svg>
  </span>;
}
