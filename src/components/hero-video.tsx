"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { useMotionPreference } from "@/lib/motion-preference";
import { TeddyFrames, TEDDY_LAST_FRAME } from "@/lib/teddy-frames";
import { useSiteTheme } from "./site-theme";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (update: () => void) => {
  const query = matchMedia(reducedMotionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};
const readsReducedMotion = () => matchMedia(reducedMotionQuery).matches;

export function HeroVideo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const steer = useRef<(delta: number) => void>(() => {});
  const [decodedTheme, setDecodedTheme] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const motionEnabled = useMotionPreference();
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, readsReducedMotion, () => false);
  const enabled = motionEnabled;
  const { mode } = useSiteTheme();
  const progress = useRef(0);
  const interacted = useRef(false);
  const decoded = decodedTheme === mode;

  useEffect(() => {
    const element = canvas.current;
    const hero = wrapper.current?.closest<HTMLElement>(".home-hero");
    const drawing = element?.getContext("2d");
    if (!element || !hero || !drawing || !enabled) return;
    let disposed = false;
    let previousX: number | null = null;
    let target = progress.current;
    let started = false;
    let visible = true;
    let painted = -1;
    const playhead = { frame: target };
    const frames = new TeddyFrames(matchMedia("(max-width:600px)").matches, mode);
    const paintReady = () => {
      if (disposed || document.hidden || !visible) return;
      const ready = frames.nearest(Math.round(playhead.frame));
      if (!ready || ready.index === painted) return;
      drawing.clearRect(0, 0, element.width, element.height);
      drawing.drawImage(ready.image, 0, 0, element.width, element.height);
      painted = ready.index;
      element.dataset.frame = String(ready.index);
      setDecodedTheme(mode);
    };
    const paint = () => {
      if (disposed || document.hidden || !visible) return;
      paintReady();
      void frames.load(Math.round(playhead.frame)).then(() => {
        if (!disposed) { setFailed(false); paintReady(); }
      }).catch(() => { if (!disposed) setFailed(true); });
    };
    let follow: ReturnType<typeof gsap.quickTo>;
    const context = gsap.context(() => {
      follow = gsap.quickTo(playhead, "frame", { duration: .22, ease: "power2.out", onUpdate: paint });
    }, wrapper);
    const start = () => {
      if (started) return;
      started = true;
      interacted.current = true;
      frames.preload();
      paint();
    };
    // Direct user input remains available with reduced motion; skip the eased chase.
    const seek = (next: number) => {
      if (reducedMotion) { gsap.set(playhead, { frame: next }); paint(); }
      else follow(next);
    };
    steer.current = delta => {
      start();
      target = gsap.utils.clamp(0, TEDDY_LAST_FRAME, target + delta * TEDDY_LAST_FRAME);
      progress.current = target;
      seek(target);
    };
    const move = (event: PointerEvent) => {
      if (document.hidden || !visible || (event.target instanceof Element && event.target.closest("button,input,a"))) { previousX = null; return; }
      if (event.pointerType === "touch" && !event.buttons) return;
      start();
      const previous = previousX;
      previousX = event.clientX;
      if (previous !== null) steer.current((event.clientX - previous) / (hero.clientWidth * .85));
    };
    const reset = () => { previousX = null; };
    const visibility = () => { reset(); if (document.hidden) follow.tween.pause(); else if (started) { seek(target); paintReady(); } };
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (!visible) { follow.tween.pause(); reset(); }
      else if (started) { seek(target); paintReady(); }
    });
    observer.observe(hero);
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", reset);
    hero.addEventListener("pointerup", reset);
    hero.addEventListener("pointercancel", reset);
    document.addEventListener("visibilitychange", visibility);
    if (interacted.current) start();
    return () => {
      disposed = true;
      steer.current = () => {};
      follow.tween.kill();
      context.revert();
      frames.dispose();
      observer.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      hero.removeEventListener("pointerup", reset);
      hero.removeEventListener("pointercancel", reset);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, attempt, mode, reducedMotion]);

  return <div ref={wrapper} className="home-hero-media teddy-sequence-media" tabIndex={0} role="group" aria-label="Interactive teddy. Use left and right arrow keys to rotate." onFocus={() => steer.current(0)} onPointerDown={() => steer.current(0)} onKeyDown={event => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    steer.current(event.key === "ArrowRight" ? .06 : -.06);
  }}>
    {/* CSS selects the correct supplied video poster before hydration as well. */}
    <picture className="teddy-light-poster" style={{ visibility: decoded && enabled ? "hidden" : "visible" }}><source media="(max-width:600px)" srcSet="/assets/landing/teddy-sequence/light/000-small.webp"/><img className="teddy-poster" src="/assets/landing/teddy-sequence/light/poster.webp" width={960} height={541} alt="" fetchPriority="high" loading="eager" decoding="async" /></picture>
    <picture className="teddy-dark-poster" style={{ visibility: decoded && enabled ? "hidden" : "visible" }}><source media="(max-width:600px)" srcSet="/assets/landing/teddy-sequence/dark-flow/000-small.webp"/><img className="teddy-poster" src="/assets/landing/teddy-sequence/dark-flow/poster.webp" width={960} height={540} alt="" loading="eager" decoding="async" /></picture>
    <canvas ref={canvas} className="teddy-sequence" data-theme={mode} width={960} height={541} aria-hidden="true" style={{ opacity: decoded && enabled ? 1 : 0 }} />
    {failed && <button type="button" className="teddy-load-error" onClick={() => { setFailed(false); setDecodedTheme(null); setAttempt(value => value + 1); }}>Retry teddy animation</button>}
  </div>;
}
