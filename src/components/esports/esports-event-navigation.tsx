"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent } from "@/lib/esports/types";
import s from "./esports-event-navigation.module.css";

import { visibleEventSections } from "@/lib/esports/event-sections";
export function EsportsEventNavigation({ event, activeTab, mode = event?.status?"ongoing":"completed" }: { event?: Pick<CompletedEsportsEvent, "game" | "slug" | "status">; activeTab: string; mode?:"upcoming"|"ongoing"|"completed" }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  function measure() {
    const element = nav.current;
    if (!element) return;
    const next = { start: element.scrollLeft <= 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 };
    setEdges(previous => previous.start === next.start && previous.end === next.end ? previous : next);
  }
  useEffect(() => {
    const element = nav.current;
    if (!element) return;
    const compact = window.matchMedia("(max-width: 900px)");
    function revealActive() {
      const active = element!.querySelector<HTMLElement>('[aria-current="page"]');
      if (compact.matches && active) element!.scrollLeft = active.offsetLeft - (element!.clientWidth - active.offsetWidth) / 2;
      measure();
    }
    revealActive();
    const observer = new ResizeObserver(revealActive);
    observer.observe(element);
    compact.addEventListener("change", revealActive);
    return () => { observer.disconnect(); compact.removeEventListener("change", revealActive); };
  }, [activeTab, event?.game, event?.slug]);
  function scroll(direction: number) {
    const element = nav.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className={s.navigation}>
    <button className={s.scrollButton} type="button" aria-label="Show previous event sections" aria-controls="esports-event-menu" disabled={edges.start} onClick={() => scroll(-1)}><CaretLeftIcon size={19} aria-hidden="true" /></button>
    <nav ref={nav} id="esports-event-menu" className={s.menu} aria-label="Event menu" onScroll={measure}>
      {visibleEventSections(mode).map(([tab, label]) => <Link key={tab} href={{ pathname, query: { tab } }}
        prefetch={false} scroll={false} data-transition-ignore aria-current={activeTab === tab ? "page" : undefined}>{label}</Link>)}
    </nav>
    <button className={s.scrollButton} type="button" aria-label="Show more event sections" aria-controls="esports-event-menu" disabled={edges.end} onClick={() => scroll(1)}><CaretRightIcon size={19} aria-hidden="true" /></button>
  </div>;
}
