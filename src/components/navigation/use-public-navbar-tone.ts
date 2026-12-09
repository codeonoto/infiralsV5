"use client";

import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { publicNavbarPalette } from "./public-navbar-palette";
import { navbarSurfacePath } from "./navbar-section-mask";

gsap.registerPlugin(ScrollTrigger);

/** One interactive header. Inert paint copies use its measured geometry, never another layout. */
export function usePublicNavbarTone(ref: RefObject<HTMLElement | null>, pathname: string, mode: "light" | "dark", motion: boolean) {
  useLayoutEffect(() => {
    const header = ref.current;
    const content = header?.querySelector<HTMLElement>(":scope > .public-inner");
    if (!header || !content || header.dataset.initialTone === "xskill") return;
    const defaultTone = pathname === "/creators" ? "creators" : pathname === "/about" || pathname === "/esports/about" || pathname.startsWith("/careers") ? "dark" : "canvas";
    const basePalette = publicNavbarPalette(mode, defaultTone, pathname === "/");
    const layers = ["dark", "white"].map(tone => {
      const layer = document.createElement("div");
      layer.className = "public-tone-layer";
      layer.dataset.skin = tone;
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;
      gsap.set(layer, publicNavbarPalette(mode, tone, pathname === "/"));
      header.append(layer);
      return layer;
    });
    const glass = header.querySelector<HTMLElement>(".public-hero-glass");
    const paintSelector = ".public-wordmark,.public-nav,.public-actions > .site-theme-control,.public-account-actions,.public-menu-button";
    let rebuild = true;
    let frame = 0;
    let lastGlass: boolean | undefined;
    let glassTween: gsap.core.Tween | undefined;
    const syncMarkers = () => {
      const links = Array.from(content.querySelectorAll<HTMLElement>(".public-nav > *"));
      const active = links.findIndex(link => link.matches(":hover,:focus-visible"));
      for (const layer of layers) layer.querySelectorAll<HTMLElement>(".public-nav > *").forEach((link,index) => {
        link.toggleAttribute("data-paint-hover",index===active);
      });
      const controls = ".notification-bell-trigger,.site-theme-control button";
      const originals = Array.from(content.querySelectorAll<HTMLElement>(controls));
      for (const layer of layers) layer.querySelectorAll<HTMLElement>(controls).forEach((copy,index) => {
        copy.toggleAttribute("data-paint-hover", originals[index]?.matches(":hover,:focus-visible") || false);
      });
    };
    const update = () => {
      frame = 0;
      const bounds = header.getBoundingClientRect();
      const ratio = devicePixelRatio || 1;
      const snap = (value: number) => Math.round(value * ratio) / ratio;
      const paths: Record<string, string[]> = { dark: [], white: [] };
      let toneAtCentre = defaultTone;
      let chapterNear = false;
      document.querySelectorAll<HTMLElement>("main [data-nav-tone],main[data-nav-tone]").forEach(section => {
        const rect = section.getBoundingClientRect();
        if (section.matches(".home-black") && rect.top <= bounds.bottom + 96) chapterNear = true;
        if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) return;
        const isChapter = section.matches(".home-black,.home-white");
        const surface = getComputedStyle(section, isChapter ? "::before" : null);
        const scale = rect.width / Math.max(1, section.offsetWidth);
        const inset = isChapter ? (parseFloat(surface.left) || 0) * scale : 0;
        const left = snap(rect.left - bounds.left + inset), right = snap(rect.right - bounds.left - inset);
        const top = snap(rect.top - bounds.top), bottom = snap(rect.bottom - bounds.top);
        const tone = section.dataset.navTone || "canvas";
        if (top <= bounds.height / 2 && bottom > bounds.height / 2 && left <= bounds.width / 2 && right > bounds.width / 2) toneAtCentre = tone;
        if (paths[tone]) paths[tone].push(navbarSurfacePath({left,right,top,bottom,radius:(parseFloat(surface.borderTopLeftRadius) || 0) * scale}));
      });
      // Read live geometry before writing paint layers; account loading and breakpoints cannot drift.
      const slots = Array.from(content.querySelectorAll<HTMLElement>(paintSelector)).filter(slot => getComputedStyle(slot).display !== "none").map(slot => ({slot,rect:slot.getBoundingClientRect()}));
      if (rebuild) {
        for (const layer of layers) {
          layer.replaceChildren(...slots.map(({slot}) => {
            const copy = slot.cloneNode(true) as HTMLElement;
            copy.removeAttribute("id");
            copy.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
            copy.querySelectorAll("[aria-controls]").forEach(element => element.removeAttribute("aria-controls"));
            return copy;
          }));
        }
        rebuild = false;
        syncMarkers();
      }
      for (const layer of layers) {
        slots.forEach(({rect},index) => {
          const copy = layer.children[index] as HTMLElement | undefined;
          if (!copy) return;
          Object.assign(copy.style,{position:"absolute",left:`${snap(rect.left-bounds.left)}px`,top:`${snap(rect.top-bounds.top)}px`,width:`${rect.width}px`,height:`${rect.height}px`,margin:"0"});
        });
        gsap.set(layer,{clipPath:`path("${paths[layer.dataset.skin!].join(" ") || "M 0 0 H 0 V 0 Z"}")`});
      }
      const menuPalette = publicNavbarPalette(mode, toneAtCentre, pathname === "/");
      header.style.setProperty("--nav-menu-bg",menuPalette["--nav-control-bg"]);
      header.style.setProperty("--nav-menu-fg",menuPalette["--nav-control-fg"]);
      header.dataset.surface = mode === "dark" || toneAtCentre === "dark" ? "dark" : "light";
      const showGlass = pathname === "/" && !chapterNear;
      if (glass && showGlass !== lastGlass) {
        glassTween?.kill();
        glassTween = gsap.to(glass,{autoAlpha:showGlass?1:0,duration:lastGlass===undefined || !motion || matchMedia("(prefers-reduced-motion: reduce)").matches?0:.22,ease:"power2.out"});
        lastGlass = showGlass;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const rebuildPaint = () => { rebuild = true; schedule(); };
    const context = gsap.context(() => {
      gsap.set(header, basePalette);
      update();
      ScrollTrigger.create({start:0,end:"max",onUpdate:schedule,onRefresh:rebuildPaint});
    },header);
    const observer = new ResizeObserver(rebuildPaint);
    observer.observe(content);
    content.querySelectorAll<HTMLElement>(paintSelector).forEach(slot=>observer.observe(slot));
    const mutation = new MutationObserver(rebuildPaint);
    mutation.observe(content,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-pressed","aria-current","data-state","src","srcset"]});
    window.addEventListener("infirals:surface",schedule);
    window.addEventListener("resize",rebuildPaint);
    content.addEventListener("pointerover",syncMarkers);content.addEventListener("pointerout",syncMarkers);
    content.addEventListener("focusin",syncMarkers);content.addEventListener("focusout",syncMarkers);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); mutation.disconnect(); glassTween?.kill();
      window.removeEventListener("infirals:surface",schedule);window.removeEventListener("resize",rebuildPaint);
      content.removeEventListener("pointerover",syncMarkers);content.removeEventListener("pointerout",syncMarkers);
      content.removeEventListener("focusin",syncMarkers);content.removeEventListener("focusout",syncMarkers);
      context.revert();layers.forEach(layer=>layer.remove());
    };
  },[ref,pathname,mode,motion]);
}
