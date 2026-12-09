"use client";

import { useLayoutEffect, useRef } from "react";
import { publicNavbarPalette } from "../navigation/public-navbar-palette";
import { navbarSurfacePath } from "../navigation/navbar-section-mask";

export function useNavbarPanelTone(open: boolean, enabled = true, panelKey: string | null = null) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !enabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = panel.current;
      const publicHeader=document.querySelector<HTMLElement>("[data-public-navbar]");
      if(element && publicHeader) {
        const mode = document.documentElement.dataset.siteTheme === "dark" ? "dark" : "light";
        const home = publicHeader.dataset.home === "true";
        const hero = document.querySelector<HTMLElement>("[data-company-hero]");
        const initialTone = publicHeader.dataset.initialTone || "canvas";
        const baseTone = initialTone === "creators" && hero && hero.getBoundingClientRect().bottom <= element.getBoundingClientRect().top ? "canvas" : initialTone;
        const palette = publicNavbarPalette(mode, baseTone, home);
        const background=palette["--nav-control-bg"];
        const foreground=palette["--nav-control-fg"];
        element.dataset.publicNavbarMenu="";
        element.style.setProperty("--public-menu-bg",background);
        element.style.setProperty("--public-menu-ink",foreground);
        element.style.setProperty("--profile-glass-background",background);
        element.style.setProperty("--profile-text-color",foreground);
        element.style.setProperty("--profile-control-bg","color-mix(in srgb,currentColor 6%,transparent)");
        element.style.setProperty("--profile-control-border","color-mix(in srgb,currentColor 14%,transparent)");
        if (baseTone === "xskill") return;
        const rect = element.getBoundingClientRect();
        const children = Array.from(element.children).filter(child => !child.hasAttribute("data-menu-paint"));
        for (const tone of ["dark", "white"]) {
          let layer = element.querySelector<HTMLElement>(`:scope > [data-menu-paint="${tone}"]`);
          if (!layer) {
            layer = document.createElement("div");
            layer.dataset.menuPaint = tone;
            layer.setAttribute("aria-hidden", "true");
            layer.inert = true;
            element.append(layer);
          }
          const signature = children.map(child => child.outerHTML).join("");
          if (layer.dataset.signature !== signature) {
            layer.replaceChildren(...children.map(child => child.cloneNode(true)));
            layer.querySelectorAll("[id],[aria-controls]").forEach(copy => { copy.removeAttribute("id"); copy.removeAttribute("aria-controls"); });
            layer.dataset.signature = signature;
          }
          const paint = publicNavbarPalette(mode, tone, home);
          layer.style.setProperty("--public-menu-bg", paint["--nav-control-bg"]);
          layer.style.setProperty("--public-menu-ink", paint["--nav-control-fg"]);
          const paths: string[] = [];
          document.querySelectorAll<HTMLElement>("main [data-nav-tone],main[data-nav-tone]").forEach(section => {
            if (section.dataset.navTone !== tone) return;
            const bounds = section.getBoundingClientRect();
            if (bounds.bottom <= rect.top || bounds.top >= rect.bottom) return;
            const chapter = section.matches(".home-black,.home-white");
            const surface = getComputedStyle(section, chapter ? "::before" : null);
            const scale = bounds.width / Math.max(1, section.offsetWidth);
            const inset = chapter ? (parseFloat(surface.left) || 0) * scale : 0;
            paths.push(navbarSurfacePath({left:bounds.left-rect.left+inset,right:bounds.right-rect.left-inset,top:bounds.top-rect.top,bottom:bounds.bottom-rect.top,radius:(parseFloat(surface.borderTopLeftRadius)||0)*scale}));
          });
          layer.style.clipPath = `path("${paths.join(" ") || "M 0 0 H 0 V 0 Z"}")`;
          children.forEach((child,index) => {
            (layer!.children[index] as HTMLElement)?.toggleAttribute("data-paint-hover", child.matches(":hover,:focus-visible"));
          });
        }
        return;
      }
      const nav = document.querySelector<HTMLElement>(".reference-header > .header-inner .reference-nav");
      if (!element || !nav) return;
      if(document.documentElement.dataset.siteTheme === "dark") {
        element.style.background = "#141414";
        element.style.color = "#f1f0e9";
        element.style.filter = "none";
        element.style.backdropFilter = "none";
        element.querySelectorAll<HTMLElement>(".desktop-dropdown-tone").forEach(layer=>{layer.style.display="none";});
        return;
      }
      element.querySelectorAll<HTMLElement>(".desktop-dropdown-tone").forEach(layer=>{layer.style.removeProperty("display");});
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
    const mountedPanel = panel.current;
    const hoverEvents = ["pointerover", "pointerout", "focusin", "focusout"];
    hoverEvents.forEach(event => document.addEventListener(event, schedule, true));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    const paletteObserver = new MutationObserver(schedule);
    const publicHeader=document.querySelector("[data-public-navbar]");
    if(publicHeader)paletteObserver.observe(publicHeader,{attributes:true,attributeFilter:["style"]});
    const observer = new ResizeObserver(schedule);
    if (panel.current) observer.observe(panel.current);
    return () => { hoverEvents.forEach(event => document.removeEventListener(event, schedule, true)); mountedPanel?.querySelectorAll(":scope > [data-menu-paint]").forEach(layer=>layer.remove()); cancelAnimationFrame(frame); cancelAnimationFrame(openingFrame); observer.disconnect(); paletteObserver.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  // A different portal can replace the panel while the menu remains open.
  }, [open, enabled, panelKey]);
  return panel;
}


