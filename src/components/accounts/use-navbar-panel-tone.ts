"use client";

import { useLayoutEffect, useRef } from "react";

export function useNavbarPanelTone(open: boolean, enabled = true, panelKey: string | null = null) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !enabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = panel.current;
      const nav = document.querySelector<HTMLElement>(".reference-header > .header-inner .reference-nav");
      if (!element || !nav) return;
      const profile = Boolean(nav.closest("[data-profile-theme]"));
      const base = getComputedStyle(nav);
      element.style.background = profile ? base.background : "transparent";
      element.style.color = base.color;
      element.style.filter = base.filter;
      element.style.backdropFilter = profile ? base.backdropFilter : "none";
      element.style.setProperty("-webkit-backdrop-filter", profile ? base.getPropertyValue("-webkit-backdrop-filter") : "none");
      if (profile) return;
      const rect = element.getBoundingClientRect();
      const paths: Record<string, string[]> = { dark: [], white: [] };
      const covers: string[] = [];
      const darkCutouts: string[] = [];
      document.querySelectorAll<HTMLElement>("[data-nav-tone]").forEach(section => {
        const tone = section.dataset.navTone || "canvas";
        if (!paths[tone]) return;
        const bounds = section.getBoundingClientRect();
        if (bounds.bottom <= rect.top || bounds.top >= rect.bottom) return;
        const surface = section.matches(".home-black, .home-white") ? getComputedStyle(section, "::before") : getComputedStyle(section);
        const inset = section.matches(".home-black, .home-white") ? parseFloat(surface.left) || 0 : 0;
        const left = bounds.left - rect.left + inset;
        const right = bounds.right - rect.left - inset;
        const top = bounds.top - rect.top;
        const bottom = bounds.bottom - rect.top;
        const radius = Math.min((parseFloat(surface.borderTopLeftRadius) || 0) * bounds.width / Math.max(1, section.offsetWidth), (right - left) / 2);
        const path = radius > 0 ? `M ${left+radius} ${top} H ${right-radius} A ${radius} ${radius} 0 0 1 ${right} ${top+radius} V ${bottom} H ${left} V ${top+radius} A ${radius} ${radius} 0 0 1 ${left+radius} ${top} Z` : `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;
        paths[tone].push(path);
        // The expanding white chapter sits inside a dark stage. Do not paint
        // that dark backing beneath the white layer's antialiased perimeter.
        const darkParent = section.parentElement?.closest('[data-nav-tone="dark"]');
        if (tone === "white" && darkParent) darkCutouts.push(path);
        else covers.push(path);
      });
      element.dataset.menuSkin = "canvas";
      // Glass navbar treatments (for example Esports) must not make the
      // dropdown translucent. Use the shared opaque surface token instead.
      element.style.setProperty("--menu-base-background", base.getPropertyValue("--nav-control-bg").trim() || base.backgroundColor);
      // Cut the themed regions out of the base. The old full-size light base
      // remained beneath dark overlays and leaked through rounded antialiased edges.
      const canvas = `M -10000 -10000 H 10000 V 10000 H -10000 Z`;
      element.style.setProperty("--menu-base-clip", `path(evenodd, "${canvas} ${covers.join(" ")}")`);
      element.querySelectorAll<HTMLElement>(".desktop-dropdown-tone").forEach(layer => {
        const skin = layer.dataset.skin || "";
        const source = document.querySelector<HTMLElement>(`.header-tone-layer[data-skin="${skin}"] .reference-nav`);
        if (!source) return;
        const paint = getComputedStyle(source);
        layer.style.background = paint.getPropertyValue("--nav-control-bg").trim() || paint.backgroundColor;
        layer.style.color = paint.color;
        layer.style.filter = paint.filter;
        layer.style.border = "0";
        layer.style.boxShadow = "none";
        layer.style.backdropFilter = "none";
        layer.style.setProperty("-webkit-backdrop-filter", "none");
        const regions = skin === "dark" ? [...paths.dark, ...darkCutouts] : paths[skin];
        layer.style.clipPath = `path(evenodd, "${regions?.join(" ") || "M 0 0 H 0 V 0 Z"}")`;
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    // Radix may mount/position its portal after the parent's first layout effect.
    // Repaint during the short entrance so a menu opened over dark content does
    // not retain its light default until the next user scroll.
    const openingUntil = performance.now() + 260;
    let openingFrame = 0;
    const paintOpening = () => {
      update();
      if (performance.now() < openingUntil) openingFrame = requestAnimationFrame(paintOpening);
    };
    openingFrame = requestAnimationFrame(paintOpening);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    const observer = new ResizeObserver(schedule);
    if (panel.current) observer.observe(panel.current);
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(openingFrame); observer.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  // A different portal can replace the panel while the menu remains open.
  }, [open, enabled, panelKey]);
  return panel;
}
