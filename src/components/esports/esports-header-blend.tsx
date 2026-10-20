"use client";

import { useEffect } from "react";
import styles from "@/app/esports/esports.module.css";

export function EsportsHeaderBlend() {
  useEffect(() => {
    const page = document.getElementById("main");
    const chapter = document.getElementById("next-move");
    const header = document.querySelector<HTMLElement>(".reference-header");
    const journey = page?.querySelector<HTMLElement>("[data-nav-tone]");
    if (!page || !chapter || !header || !journey) return;
    const glass = document.createElement("div");
    glass.className = styles.headerGlass;
    glass.setAttribute("aria-hidden", "true");
    glass.style.backdropFilter = "blur(18px)";
    glass.style.setProperty("-webkit-backdrop-filter", "blur(18px)");
    header.prepend(glass);
    let frame = 0;
    const update = () => {
      frame = 0;
      const headerRect = header.getBoundingClientRect();
      const headerHeight = `${headerRect.height}px`;
      if (glass.style.getPropertyValue("--header-height") !== headerHeight) glass.style.setProperty("--header-height", headerHeight);
      const active = String(journey.dataset.phase !== "locked" && chapter.getBoundingClientRect().bottom > headerRect.bottom && journey.getBoundingClientRect().bottom > headerRect.bottom);
      if (page.dataset.headerGlass !== active) page.dataset.headerGlass = active;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(schedule);
    resize.observe(header);
    resize.observe(chapter);
    const phaseObserver = new MutationObserver(schedule);
    phaseObserver.observe(journey, { attributes: true, attributeFilter: ["data-phase"] });
    window.addEventListener("scroll", schedule, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      resize.disconnect();
      phaseObserver.disconnect();
      glass.remove();
      delete page.dataset.headerGlass;
    };
  }, []);
  return null;
}
