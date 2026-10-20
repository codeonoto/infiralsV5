"use client";
import { useEffect, useRef, useState } from "react";
import { PentagonIcon } from "@phosphor-icons/react";
import { useMotionPreference } from "@/lib/motion-preference";
import styles from "./company.module.css";
const defaultSections = [["vision", "Vision"], ["mission", "Mission"], ["first-principles", "First principles"], ["team", "The team"]];
export function AboutNavigation({ sections = defaultSections, label = "About sections" }: { sections?: string[][]; label?: string }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState("vision");
  const motion = useMotionPreference();
  useEffect(() => {
    const element = nav.current;
    const chapter = element?.closest<HTMLElement>("[data-about-chapter]");
    if (!element || !chapter) return;
    const nodes = sections.map(([id]) => document.getElementById(id)).filter((node): node is HTMLElement => !!node);
    let frame = 0;
    let visible = false;
    const update = () => {
      frame = 0;
      const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom || 108;
      const line = headerBottom + (window.innerWidth <= 700 ? 108 : 72);
      let current = nodes[0]?.id || "vision";
      for (const node of nodes) if (node.getBoundingClientRect().top <= line) current = node.id;
      setActive(previous => previous === current ? previous : current);
    };
    const schedule = () => { if (visible && !frame) frame = requestAnimationFrame(update); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(chapter);
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, [sections]);
  return <aside className={styles.sidebar}><nav ref={nav} className={styles.sectionNav} aria-label={label}>{sections.map(([id,label]) => <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={event => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    history.replaceState(null, "", `#${id}`);
    target.scrollIntoView({behavior: motion ? "smooth" : "instant", block: "start"});
  }}><PentagonIcon weight="fill" size={10} aria-hidden="true"/>{label}</a>)}</nav></aside>;
}
