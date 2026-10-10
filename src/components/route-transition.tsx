"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useMotionPreference } from "@/lib/motion-preference";
import "./route-transition.css";

const navigationEvent = "infirals:navigate";
export function navigateWithTransition(href: string) {
  window.dispatchEvent(new CustomEvent(navigationEvent, { detail: href }));
}

const transitionColor = "rgb(243, 240, 233)";

const tileDuration = .44;
const tileStagger = .06;

export function RouteTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const motion = useMotionPreference();
  const surface = useRef<HTMLDivElement>(null);
  const tween = useRef<gsap.core.Animation | null>(null);
  const pending = useRef(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousPath = useRef<string | null>(null);
  const arrivalPending = useRef(pathname !== "/");

  useLayoutEffect(() => {
    const element = surface.current;
    if (!element) return;
    const changed = previousPath.current !== null && previousPath.current !== pathname;
    previousPath.current = pathname;
    if (changed) {
      arrivalPending.current = false;
      document.documentElement.dataset.siteNavigated = "true";
    }
    if (!motion) {
      // The hydration snapshot is false; retain the server-painted reload cover.
      if (document.documentElement.dataset.routeRefresh === "true" && document.documentElement.dataset.motion !== "off") return;
      delete document.documentElement.dataset.routeRefresh;
      tween.current?.kill();
      if (timeout.current) clearTimeout(timeout.current);
      pending.current = false;
      gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0% 100% 0% 0%)" });
      element.dataset.phase = "idle";
      if (document.documentElement.dataset.motion === "off") arrivalPending.current = false;
      return;
    }
    const reveal = () => {
      delete document.documentElement.dataset.routeRefresh;
      element.dataset.phase = "enter";
      const color = transitionColor;
      element.dataset.to = color;
      element.dataset.color = color;
      tween.current = gsap.to(element.querySelectorAll(".site-transition-tile"), {
        clipPath: "inset(0% 100% 0% 0%)",
        backgroundColor: color,
        duration: tileDuration,
        stagger: tileStagger,
        ease: "power2.inOut",
        onComplete: () => {
        pending.current = false;
        element.dataset.phase = "idle";
        },
      });
    };
    if (!changed) {
      // Home refresh/preloading stays entirely with its existing loader.
      if (!arrivalPending.current) return;
      arrivalPending.current = false;
      pending.current = true;
      element.dataset.color = transitionColor;
      gsap.set(element, { "--transition-color": element.dataset.color });
      element.dataset.phase = "leave";
      const tiles = element.querySelectorAll(".site-transition-tile");
      if (document.documentElement.dataset.routeRefresh === "true") {
        element.dataset.phase = "covered";
        gsap.set(tiles, { clipPath: "inset(0% 0% 0% 0%)", backgroundColor: transitionColor });
        let cancelled = false;
        let frame = 0;
        document.fonts.ready.then(() => {
          if (!cancelled) frame = requestAnimationFrame(() => { if (!cancelled) reveal(); });
        });
        return () => { cancelled = true; cancelAnimationFrame(frame); };
      }
      gsap.set(tiles, { clipPath: "inset(0% 100% 0% 0%)", backgroundColor: element.dataset.color });
      tween.current = gsap.to(tiles, {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: tileDuration,
        stagger: tileStagger,
        ease: "power2.inOut",
        onComplete: reveal,
      });
      return;
    }
    if (timeout.current) clearTimeout(timeout.current);
    // History can commit before the closing strips have finished.
    if (pending.current && element.dataset.phase === "leave") {
      tween.current?.eventCallback("onComplete", reveal);
    } else {
      tween.current?.kill();
      pending.current = true;
      gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0% 0% 0% 0%)" });
      reveal();
    }
  }, [pathname, motion]);

  useEffect(() => {
    function cover(onCovered: () => void) {
      const element = surface.current;
      if (!element) return;
      tween.current?.kill();
      pending.current = true;
      document.documentElement.dataset.siteNavigated = "true";
      if (timeout.current) clearTimeout(timeout.current);
      const color = transitionColor;
      element.dataset.phase = "leave";
      element.dataset.from = color;
      element.dataset.color = color;
      gsap.set(element, { "--transition-color": color });
      gsap.set(element.querySelectorAll(".site-transition-tile"), { backgroundColor: color });
      timeout.current = setTimeout(() => {
        tween.current?.kill();
        tween.current = gsap.to(element.querySelectorAll(".site-transition-tile"), {
          clipPath: "inset(0% 100% 0% 0%)", duration: tileDuration, stagger: tileStagger,
          onComplete: () => { pending.current = false; element.dataset.phase = "idle"; },
        });
      }, 8000);
      tween.current = gsap.to(element.querySelectorAll(".site-transition-tile"), {
        clipPath: "inset(0% 0% 0% 0%)", duration: tileDuration, stagger: tileStagger, ease: "power2.inOut",
        onComplete: () => { element.dataset.phase = "covered"; onCovered(); },
      });
    }
    function navigate(href: string) {
      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      const target = destination.pathname + destination.search + destination.hash;
      if (destination.pathname === pathname) { router.push(target); return; }
      if (pending.current) return;
      document.documentElement.dataset.siteNavigated = "true";
      if (!motion) { router.push(target); return; }
      router.prefetch(target);
      cover(() => router.push(target));
    }
    function handleClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("data-managed-transition") || anchor.hasAttribute("data-transition-ignore")) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.protocol !== window.location.protocol || destination.pathname === pathname) return;
      event.preventDefault();
      navigate(anchor.href);
    }
    function handleRequest(event: Event) {
      const href = (event as CustomEvent<string>).detail;
      if (typeof href === "string" && href.startsWith("/") && !href.startsWith("//")) navigate(href);
    }
    function handleHistory() {
      if (window.location.pathname === pathname) return;
      document.documentElement.dataset.siteNavigated = "true";
      if (motion) cover(() => {});
    }
    document.addEventListener("click", handleClick, true);
    window.addEventListener(navigationEvent, handleRequest);
    window.addEventListener("popstate", handleHistory);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener(navigationEvent, handleRequest);
      window.removeEventListener("popstate", handleHistory);
    };
  }, [pathname, router, motion]);
  useEffect(() => () => { tween.current?.kill(); if (timeout.current) clearTimeout(timeout.current); }, []);
  return <div ref={surface} className="site-route-transition" data-phase="idle" aria-hidden="true">
    {Array.from({ length: 5 }, (_, index) => <div key={index} className="site-transition-tile" style={{ top: `${index * 20}%` }}><div className="site-transition-logo" style={{ top: `${50 - index * 20}vh` }} /></div>)}
  </div>;
}
