"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { BrandLogo } from "./brand-logo";
import { useMotionPreference } from "@/lib/motion-preference";
import { MorphingText } from "@/registry/magicui/morphing-text";

const loaderWords = ["INFIRALS", "PLAY", "CREATE", "BELONG"];

export function HomeLoader() {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotionPreference();
  useEffect(() => {
    if (!root.current || !motion || document.documentElement.dataset.siteNavigated === "true") return;
    const started = performance.now();
    let disposed = false;
    let completed = 0;
    const cleanups: (() => void)[] = [];
    const context = gsap.context(() => {
      gsap.fromTo(".home-loader-brand",{y:24},{y:0,duration:1.2,ease:"power3.out"});
    },root);

    const waitFor = (target: EventTarget, event: string) => new Promise<void>(resolve => {
      const done = () => { cleanup(); resolve(); };
      const timeout = window.setTimeout(done, 8000);
      const cleanup = () => { window.clearTimeout(timeout); target.removeEventListener(event, done); target.removeEventListener("error", done); };
      target.addEventListener(event, done, { once:true });
      target.addEventListener("error", done, { once:true });
      cleanups.push(cleanup);
    });
    const video = document.querySelector<HTMLVideoElement>(".home-hero video");
    const assets = [
      document.fonts.ready,
      document.readyState === "complete" ? Promise.resolve() : waitFor(window, "load"),
      !video || video.readyState >= 2 || video.error ? Promise.resolve() : waitFor(video, "loadeddata"),
    ];
    const readiness = assets.map(asset => Promise.resolve(asset).catch(() => undefined).then(() => {
      if (disposed) return;
      completed += 1;
      context.add(() => gsap.to(".home-loader-line",{scaleX:completed / assets.length * .85,duration:.6,ease:"power2.out",overwrite:true}));
    }));
    Promise.all(readiness).then(() => {
      if (disposed) return;
      context.add(() => gsap.delayedCall(Math.max(0, 4.5 - (performance.now() - started) / 1000), () => {
        context.add(() => {
          gsap.killTweensOf(".home-loader-line");
          gsap.timeline().to(".home-loader-line",{scaleX:1,duration:.45,ease:"power2.out"})
            .to(".home-loader-line",{scaleY:0,autoAlpha:0,duration:.18,ease:"power2.out"})
            .to(root.current,{yPercent:-100,duration:1.35,ease:"power3.inOut"},">+.15")
            .set(root.current,{visibility:"hidden"});
        });
      }));
    });
    return () => { disposed = true; cleanups.forEach(cleanup => cleanup()); context.revert(); };
  },[motion]);
  return <div ref={root} className="home-loader" style={{backdropFilter:"blur(26px) saturate(180%)",WebkitBackdropFilter:"blur(26px) saturate(180%)"}} aria-hidden="true"><div className="home-loader-window"><div className="home-loader-brand"><BrandLogo decorative/><span className="home-loader-name"><MorphingText texts={loaderWords} interval={.5} duration={.9} loop={false}/></span></div></div><div className="home-loader-line"/></div>;
}
