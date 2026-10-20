"use client";

import { useCallback, useEffect, useRef } from "react";

import { useMotionPreference } from "@/lib/motion-preference";

export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);

  const targetTime = useRef(0);
  const seeking = useRef(false);
  const frame = useRef(0);
  const previousX = useRef<number | null>(null);
  const enabled = useMotionPreference();

  // Coalesce pointer events and approach the latest target one decoded frame at a time.
  const executeSeek = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const element = video.current;
      if (!element || document.hidden || !Number.isFinite(element.duration) || element.duration <= 0 || seeking.current) return;
      const end = Math.max(0, element.duration - 0.04);
      const target = Math.max(0, Math.min(end, targetTime.current));
      const distance = target - element.currentTime;
      if (Math.abs(distance) > 0.012) {
        seeking.current = true;
        element.currentTime = Math.abs(distance) < .04 ? target : element.currentTime + distance * .4;
      }
    });
  }, []);

  const handleSeeked = useCallback(() => {
    seeking.current = false;
    executeSeek();
  }, [executeSeek]);

  useEffect(() => {
    const element = video.current;
    element?.pause();
    previousX.current = null;
    const hero = wrapper.current?.closest<HTMLElement>(".home-hero");
    if (!hero || !enabled) return;
    const move = (event: PointerEvent) => {
      if ((event.target instanceof Element && event.target.closest("button, input, a"))) {
        previousX.current = null;
        return;
      }
      const previous = previousX.current;
      previousX.current = event.clientX;
      if (previous === null || !element || !Number.isFinite(element.duration)) return;
      const offset = (event.clientX - previous) / (hero.clientWidth * 0.85) * element.duration;
      targetTime.current = Math.max(0, Math.min(element.duration - 0.04, targetTime.current + offset));
      executeSeek();
    };
    const reset = () => { previousX.current = null; };
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", reset);
    hero.addEventListener("pointerup", reset);
    hero.addEventListener("pointercancel", reset);
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      hero.removeEventListener("pointerup", reset);
      hero.removeEventListener("pointercancel", reset);
    };
  }, [enabled, executeSeek]);

  return <div ref={wrapper} className="home-hero-media" tabIndex={0} role="group" aria-label="Interactive teddy. Use left and right arrow keys to rotate." onKeyDown={event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const element = video.current;
    if (!element || !Number.isFinite(element.duration)) return;
    event.preventDefault();
    targetTime.current = Math.max(0,Math.min(element.duration - .04,targetTime.current + (event.key === "ArrowRight" ? 1 : -1) * element.duration * .06));
    executeSeek();
  }}>
    <video ref={video} muted playsInline preload="auto" onLoadedMetadata={() => {
      const element = video.current;
      if (element) { element.pause(); targetTime.current = element.currentTime; }
    }} onSeeked={handleSeeked} aria-label="Teddy animation controlled by horizontal movement">
      <source src="/assets/landing/animated-teddy-scrub.mp4" type="video/mp4"/>
    </video>

  </div>;
}
