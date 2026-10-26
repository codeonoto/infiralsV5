"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import s from "./paginated-collection.module.css";

function subscribe(callback: () => void) {
  const queries = [window.matchMedia("(max-width:600px)"), window.matchMedia("(max-width:1000px)")];
  queries.forEach(query => query.addEventListener("change", callback));
  return () => queries.forEach(query => query.removeEventListener("change", callback));
}
function pageSize() {
  return window.matchMedia("(max-width:600px)").matches ? 3 : window.matchMedia("(max-width:1000px)").matches ? 6 : 9;
}

/** Three rows at every breakpoint; filters and resizing return to the first page. */
export function PaginatedCollection({ items, collectionKey, className, label }: { items: ReactNode[]; collectionKey: string; className: string; label: string }) {
  const size = useSyncExternalStore(subscribe, pageSize, () => 9);
  return <CollectionPage key={`${collectionKey}:${size}`} items={items} size={size} className={className} label={label} />;
}

function CollectionPage({ items, size, className, label }: { items: ReactNode[]; size: number; className: string; label: string }) {
  const [requestedPage, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(requestedPage, pages - 1);
  const grid = useRef<HTMLDivElement>(null);
  const go = (next: number) => {
    setPage(next);
    grid.current?.focus({ preventScroll: true });
    grid.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  return <>
    <div ref={grid} className={`${className} ${s.grid}`} role="group" tabIndex={-1} aria-label={label}>{items.slice(page * size, (page + 1) * size)}</div>
    {pages > 1 && <nav className={s.pagination} aria-label={`${label} pages`}>
      <span role="status" aria-live="polite">{page + 1} / {pages}</span>
      <button type="button" aria-label={`Previous ${label.toLowerCase()} page`} onClick={() => go(page - 1)} disabled={page === 0}><ArrowLeftIcon size={21} aria-hidden="true" /></button>
      <button type="button" aria-label={`Next ${label.toLowerCase()} page`} onClick={() => go(page + 1)} disabled={page === pages - 1}><ArrowRightIcon size={21} aria-hidden="true" /></button>
    </nav>}
  </>;
}
