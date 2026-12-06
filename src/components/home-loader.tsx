"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { BrandLogo } from "./brand-logo";
import { useMotionPreference } from "@/lib/motion-preference";
import { MorphingText } from "@/registry/magicui/morphing-text";

const loaderWords = ["INFIRALS", "PLAY", "CREATE", "BELONG"];
const MAX_WAIT_MS = 1000;
const loaderMedia = "(min-width: 801px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribeToLoaderMedia(onChange: () => void) {
  const query = window.matchMedia(loaderMedia);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function HomeLoader() {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotionPreference();
  const showLoader = useSyncExternalStore(subscribeToLoaderMedia, () => window.matchMedia(loaderMedia).matches, () => true);
  useEffect(() => {
    const el = root.current;
    if (!el || !motion || !showLoader) return;
    const navType = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slowConnection = Boolean(connection?.saveData || connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g");
    if (document.documentElement.dataset.siteNavigated === "true" || navType?.type === "reload" || slowConnection) {
      gsap.set(el, { autoAlpha: 0, visibility: "hidden", display: "none" });
      return;
    }
    let disposed = false;
    const context = gsap.context(() => {
      gsap.fromTo(".home-loader-brand", { y: 18 }, { y: 0, duration: 0.65, ease: "power3.out" });
      gsap.to(".home-loader-line", { scaleX: 0.75, duration: 0.5, ease: "power2.out" });
    }, root);

    let readinessTimeout = 0;
    const deadline = new Promise<void>(resolve => { readinessTimeout = window.setTimeout(resolve, MAX_WAIT_MS); });
    const fontsReady = Promise.resolve(document.fonts?.ready).catch(() => undefined);
    Promise.race([fontsReady, deadline]).then(() => {
      if (disposed) return;
      window.clearTimeout(readinessTimeout);
      context.add(() => {
        gsap.killTweensOf(".home-loader-line");
        gsap.timeline()
          .to(".home-loader-line", { scaleX: 1, duration: 0.28, ease: "power2.out" })
          .to(".home-loader-line", { scaleY: 0, autoAlpha: 0, duration: 0.14, ease: "power2.out" })
          .to(el, { yPercent: -100, duration: 0.5, ease: "power3.inOut" })
          .set(el, { autoAlpha: 0, visibility: "hidden" });
      });
    });
    return () => {
      disposed = true;
      window.clearTimeout(readinessTimeout);
      context.revert();
    };
  }, [motion, showLoader]);
  if (!showLoader) return null;
  return <div ref={root} className="home-loader" aria-hidden="true"><div className="home-loader-window"><div className="home-loader-brand"><BrandLogo decorative/><span className="home-loader-name"><MorphingText texts={loaderWords} interval={.4} duration={.6} loop={false}/></span></div></div><div className="home-loader-line"/></div>;
}
