"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useMotionPreference } from "@/lib/motion-preference";

export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);

  const [requested, setRequested] = useState(false);
  const [posterReady, setPosterReady] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoDecoded, setVideoDecoded] = useState(false);
  const [failed, setFailed] = useState(false);
  const requestVideo = useCallback(() => setRequested(true), []);
  const targetFraction = useRef(0);
  const seeking = useRef(false);
  const frame = useRef(0);
  const previousX = useRef<number | null>(null);
  const enabled = useMotionPreference();

  useEffect(() => {
    // A cached image can finish before React attaches its load listener.
    if (poster.current?.complete && poster.current.naturalWidth > 0) setPosterReady(true);
  }, []);

  // Coalesce pointer events and approach the latest target one decoded frame at a time.
  const executeSeek = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const element = video.current;
      if (!element || document.hidden || !Number.isFinite(element.duration) || element.duration <= 0 || seeking.current) return;
      const end = Math.max(0, element.duration - 0.04);
      const target = Math.max(0, Math.min(end, targetFraction.current * element.duration));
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
      requestVideo();
      const previous = previousX.current;
      previousX.current = event.clientX;
      if (previous === null) return;
      const offset = (event.clientX - previous) / (hero.clientWidth * 0.85);
      targetFraction.current = Math.max(0, Math.min(1, targetFraction.current + offset));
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
  }, [enabled, executeSeek, requestVideo]);

  return <div ref={wrapper} className="home-hero-media" tabIndex={0} role="group" aria-label="Interactive teddy. Use left and right arrow keys to rotate." onFocus={requestVideo} onPointerDown={requestVideo} onKeyDown={event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    requestVideo();
    targetFraction.current = Math.max(0,Math.min(1,targetFraction.current + (event.key === "ArrowRight" ? .06 : -.06)));
    executeSeek();
  }}>
    {/* Keep the critical first frame paint independent of video initialization. */}
    {/* eslint-disable-next-line @next/next/no-img-element -- Native image shares the exact preloaded first-frame URL. */}
    <img ref={poster} className="teddy-poster" src="/assets/landing/teddy-first-frame.webp" width={1280} height={720} alt="" fetchPriority="high" loading="eager" decoding="async" style={{ visibility: videoDecoded ? "hidden" : "visible" }} onLoad={() => setPosterReady(true)} onError={() => { setPosterReady(true); setFailed(true); }} />
    <video ref={video} style={{ position: "absolute", inset: 0, opacity: videoDecoded ? 1 : 0 }} muted playsInline preload={requested ? "auto" : "none"} src={requested ? "/assets/landing/animated-teddy-scrub-v2.mp4" : undefined} onLoadedData={() => {
      setVideoDecoded(true);
      const element = video.current;
      if (element) { seeking.current = false; element.pause(); executeSeek(); }
    }} onCanPlayThrough={() => setVideoReady(true)} onProgress={() => {
      const element = video.current;
      if (element && Number.isFinite(element.duration) && element.buffered.length && element.buffered.start(0) < .1 && element.buffered.end(element.buffered.length - 1) >= element.duration - .05) setVideoReady(true);
    }} onError={() => { setVideoReady(false); setFailed(true); }} onSeeked={handleSeeked} aria-label="Teddy animation controlled by horizontal movement">

    </video>
    {failed ? <button type="button" className="teddy-load-error" onClick={() => { setFailed(false); setVideoReady(false); requestVideo(); video.current?.load(); }}>Retry teddy animation</button> : (!posterReady || (requested && !videoReady)) && <span className="teddy-loading-status" role="status">Loading teddy…</span>}

  </div>;
}
