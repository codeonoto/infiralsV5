"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { communityCredits } from "@/content/spirals-archive";
import { PlayerCredit } from "./player-credit";

export function CommunityCredits() {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(4);
  const list = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const pageCount = Math.ceil(communityCredits.length / pageSize);
  const activePage = Math.min(page, pageCount - 1);
  useLayoutEffect(() => {
    const element = list.current;
    const story = element?.closest(".blueprint-lead")?.querySelector(".realms-lead-story");
    const sidebar = element?.closest<HTMLElement>(".blueprint-lead-sidebar");
    const address = story?.querySelector(".realms-historical-ip");
    if (!element || !story) return;
    const measure = () => {
      if (window.innerWidth < 768) { if (sidebar) sidebar.style.height = ""; setPageSize(18); return; }
      if (!grid.current || !controls.current || !sidebar || !address) return;
      const bottom = address.getBoundingClientRect().bottom;
      const height = `${bottom - sidebar.getBoundingClientRect().top}px`;
      const available = bottom - grid.current.getBoundingClientRect().top - controls.current.getBoundingClientRect().height;
      const rows = Math.max(2, Math.min(21, Math.floor((available + 7) / 63)));
      if (sidebar.style.height !== height) sidebar.style.height = height;
      setPageSize(rows * 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(story);
    if (address) observer.observe(address);
    observer.observe(element);
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); if (sidebar) sidebar.style.height = ""; };
  }, []);
  return <div ref={list} className="community-credit-list">
    <div ref={grid} className="thanks-heads" id="community-credit-names">{communityCredits.map((name, index) => <span data-current-page={Math.floor(index / pageSize) === activePage} key={name}><PlayerCredit name={name} /></span>)}</div>
    <div ref={controls} className="community-credit-pagination"><button aria-label="Previous community names" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><ArrowLeftIcon size={20} aria-hidden="true" /></button><span aria-live="polite">{activePage + 1} / {pageCount}</span><button aria-label="Next community names" disabled={activePage === pageCount - 1} onClick={() => setPage(activePage + 1)}><ArrowRightIcon size={20} aria-hidden="true" /></button></div>
  </div>;
}
