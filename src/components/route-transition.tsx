"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useMotionPreference } from "@/lib/motion-preference";
import { isAccountFlowRoute } from "@/lib/accounts/navigation";
import { isEsportsWorkspacePath, isInstantEsportsNavigation } from "@/lib/esports/shell";
import "./route-transition.css";

const navigationEvent = "infirals:navigate";
export function navigateWithTransition(href: string) {
  window.dispatchEvent(new CustomEvent(navigationEvent, { detail: href }));
}

function getTransitionColor() {
  return document.documentElement.dataset.siteTheme === "dark" ? "rgb(20, 20, 20)" : "rgb(243, 240, 233)";
}

const tileDuration = .44;
const tileStagger = .06;
const slowNavigationDelay = 8000;

export function RouteTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const motion = useMotionPreference();
  const surface = useRef<HTMLDivElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const retryHref = useRef<string | null>(null);
  const tween = useRef<gsap.core.Animation | null>(null);
  const pending = useRef(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousPath = useRef<string | null>(null);
  const arrivalPending = useRef(true);

  useLayoutEffect(() => {
    const element = surface.current;
    if (!element) return;
    const fromPath = previousPath.current;
    const changed = fromPath !== null && fromPath !== pathname;
    previousPath.current = pathname;
    // A profile reload hands straight to its section skeleton; route entries still use strips.
    if (!changed && pathname === "/account/profile/edit" && performance.getEntriesByType("navigation").some(entry => (entry as PerformanceNavigationTiming).type === "reload")) {
      arrivalPending.current = false;
    }
    if (changed) {
      arrivalPending.current = false;
      document.documentElement.dataset.siteNavigated = "true";
    }
    // The esports landing page resolves to the saved game after mounting.
    // Keep its in-flight reveal instead of covering the screen a second time.
    if (changed && fromPath !== null && isEsportsWorkspacePath(fromPath) && isEsportsWorkspacePath(pathname) && pending.current && element.dataset.phase === "enter") return;
    const instantEsportsArrival = (!changed && isEsportsWorkspacePath(pathname)) || (changed && fromPath !== null && isInstantEsportsNavigation(fromPath, pathname));
    if (isAccountFlowRoute(pathname) || instantEsportsArrival) {
      arrivalPending.current = false;
      delete document.documentElement.dataset.routeRefresh;
      tween.current?.kill();
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = null;
      pending.current = false;
      gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0% 100% 0% 0%)" });
      element.dataset.phase = "idle";
      return;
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
      if (timeout.current) clearTimeout(timeout.current);
      delete document.documentElement.dataset.routeRefresh;
      element.dataset.phase = "enter";
      const color = element.dataset.esports === "true" ? element.dataset.color || getTransitionColor() : getTransitionColor();
      element.dataset.to = color;
      element.dataset.color = color;
      const finish = () => {
        tween.current?.kill();
        gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0% 100% 0% 0%)" });
        pending.current = false;
        element.dataset.phase = "idle";
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = null;
      };
      // A throttled animation frame must never leave a blocking cover behind.
      timeout.current = setTimeout(finish, 1800);
      tween.current = gsap.to(element.querySelectorAll(".site-transition-tile"), {
        clipPath: "inset(0% 100% 0% 0%)",
        backgroundColor: color,
        duration: tileDuration,
        stagger: tileStagger,
        ease: "power2.inOut",
        onComplete: finish,
      });
    };
    if (!changed) {
      // Full reloads, including Home, use the bootstrap-painted strips.
      if (!arrivalPending.current) return;
      // Direct entries may already be painted before hydration. Never cover them late.
      if (document.documentElement.dataset.routeRefresh !== "true") {
        arrivalPending.current = false;
        return;
      }
      arrivalPending.current = false;
      pending.current = true;
      let revealed = false;
      const completeArrival = () => {
        if (revealed) return;
        revealed = true;
        reveal();
      };
      timeout.current = setTimeout(completeArrival, 1800);
      element.dataset.color = getTransitionColor();
      gsap.set(element, { "--transition-color": element.dataset.color });
      element.dataset.phase = "leave";
      const tiles = element.querySelectorAll(".site-transition-tile");
      if (document.documentElement.dataset.routeRefresh === "true") {
        element.dataset.phase = "covered";
        gsap.set(tiles, { clipPath: "inset(0% 0% 0% 0%)", backgroundColor: getTransitionColor() });
        let cancelled = false;
        let frame = 0;
        document.fonts.ready.then(() => {
          if (!cancelled) frame = requestAnimationFrame(() => { if (!cancelled) completeArrival(); });
        });
        return () => { cancelled = true; cancelAnimationFrame(frame); if (timeout.current) clearTimeout(timeout.current); };
      }
      gsap.set(tiles, { clipPath: "inset(0% 100% 0% 0%)", backgroundColor: element.dataset.color });
      tween.current = gsap.to(tiles, {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: tileDuration,
        stagger: tileStagger,
        ease: "power2.inOut",
        onComplete: completeArrival,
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
    function waitForDestination(element: HTMLDivElement, href: string) {
      if (timeout.current) clearTimeout(timeout.current);
      delete element.dataset.slow;
      retryHref.current = href;
      // The committed pathname reveals the destination. A slow request only shows recovery controls.
      timeout.current = setTimeout(() => {
        timeout.current = null;
        element.dataset.slow = "true";
        retryButton.current?.focus({ preventScroll: true });
      }, slowNavigationDelay);
    }
    function cover(href: string, onCovered: () => void, esports: boolean) {
      const element = surface.current;
      if (!element) return;
      tween.current?.kill();
      pending.current = true;
      document.documentElement.dataset.siteNavigated = "true";
      if (timeout.current) clearTimeout(timeout.current);
      // Studio's scroll surface is nested inside its theme owner.
      const theme=esports?document.querySelector<HTMLElement>('[data-ui-theme="default"]'):null;
      element.dataset.esports=String(esports);
      const styles=theme?getComputedStyle(theme):null;
      const color=styles?.getPropertyValue("--es-bg").trim()||getTransitionColor();
      element.style.setProperty("--transition-accent",styles?.getPropertyValue("--es-accent").trim()||"#2569b1");
      element.style.setProperty("--transition-ink",styles?.getPropertyValue("--es-ink").trim()||"#211a1b");
      element.dataset.phase = "leave";
      element.dataset.from = color;
      element.dataset.color = color;
      gsap.set(element, { "--transition-color": color });
      gsap.set(element.querySelectorAll(".site-transition-tile"), { backgroundColor: color });
      let committed = false;
      const completeCover = () => {
        if (committed) return;
        committed = true;
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = null;
        tween.current?.kill();
        gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0%)" });
        element.dataset.phase = "covered";
        waitForDestination(element, href);
        onCovered();
      };
      // Preserve navigation even when RAF is throttled: the old fallback
      // cancelled the tween before its router.push callback could run.
      timeout.current = setTimeout(completeCover, 1800);
      tween.current = gsap.to(element.querySelectorAll(".site-transition-tile"), {
        clipPath: "inset(0% 0% 0% 0%)", duration: tileDuration, stagger: tileStagger, ease: "power2.inOut",
        onComplete: completeCover,
      });
    }
    function navigate(href: string) {
      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      window.dispatchEvent(new Event("infirals:close-navbar-menus"));
      const target = destination.pathname + destination.search + destination.hash;
      if (destination.pathname === pathname) { router.push(target); return; }
      if (pending.current) return;
      document.documentElement.dataset.siteNavigated = "true";
      if (!motion || isAccountFlowRoute(pathname) || isAccountFlowRoute(destination.pathname) || isInstantEsportsNavigation(pathname, destination.pathname)) { router.push(target); return; }
      router.prefetch(target);
      cover(destination.href, () => router.push(target), isEsportsWorkspacePath(destination.pathname));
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
      const element = surface.current;
      if (!element) return;
      const waiting = element.dataset.phase === "leave" || element.dataset.phase === "covered";
      const destination = window.location.pathname;
      if (destination === pathname) {
        if (!waiting) return;
        tween.current?.kill();
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = null;
        pending.current = false;
        element.dataset.phase = "idle";
        gsap.set(element.querySelectorAll(".site-transition-tile"), { clipPath: "inset(0% 100% 0% 0%)" });
        return;
      }
      document.documentElement.dataset.siteNavigated = "true";
      if (waiting || (motion && !isAccountFlowRoute(pathname) && !isAccountFlowRoute(destination) && !isInstantEsportsNavigation(pathname, destination))) {
        // History already changed URL; cover synchronously before its destination paints.
        tween.current?.kill();
        pending.current = true;
        element.dataset.esports = "false";
        element.dataset.phase = "covered";
        gsap.set(element.querySelectorAll(".site-transition-tile"), {
          clipPath: "inset(0%)", backgroundColor: getTransitionColor(),
        });
        waitForDestination(element, window.location.href);
      }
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
  return <div ref={surface} className="site-route-transition" data-phase="idle">
    {Array.from({ length: 5 }, (_, index) => <div key={index} className="site-transition-tile" aria-hidden="true" style={{ top: `${index * 20}%`, backgroundPosition: `0 -${index * 20}vh` }}><div className="site-transition-logo" style={{ top: `${50 - index * 20}vh` }} /></div>)}
    <div className="site-transition-retry">
      <p id="site-transition-status" role="status">Still loading</p>
      <button ref={retryButton} type="button" aria-describedby="site-transition-status" onClick={() => {
        const href = retryHref.current;
        if (!href) return;
        if (href === window.location.href) window.location.reload();
        else window.location.assign(href);
      }}>Retry</button>
    </div>
  </div>;
}
