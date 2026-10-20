"use client";

import { useEffect, useRef } from "react";
import { AboutNavigation } from "@/components/company/about-navigation";
import styles from "./xstudio-details.module.css";

const sections = [["studio-idea", "The idea"], ["studio-services", "Services"]];

export function XstudioSidebar() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    const heading = document.getElementById("studio-people-title");
    const nav = element?.querySelector("nav");
    if (!element || !heading || !nav) return;
    let frame = 0;
    let visible = false;
    const update = () => {
      frame = 0;
      const rect = heading.getBoundingClientRect();
      // Match natural scroll speed once 10% of the heading enters the viewport.
      const distance = Math.max(0, innerHeight - rect.height * .1 - rect.top);
      nav.style.transform = `translateY(${-distance}px)`;
    };
    const schedule = () => { if (visible && !frame) frame = requestAnimationFrame(update); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(element);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("infirals:surface", schedule);
      nav.style.removeProperty("transform");
    };
  }, []);
  return <div ref={root} className={styles.sidebar}><AboutNavigation sections={sections} label="xStudio sections" /></div>;
}
