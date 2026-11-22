"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import s from "./paginated-collection.module.css";

export const CONTENT_PAGE_SIZE = 9;

function subscribe(callback: () => void) {
  const queries = [window.matchMedia("(max-width:600px)"), window.matchMedia("(max-width:1000px)")];
  queries.forEach(query => query.addEventListener("change", callback));
  return () => queries.forEach(query => query.removeEventListener("change", callback));
}
function pageSize() {
  return window.matchMedia("(max-width:600px)").matches ? 3 : window.matchMedia("(max-width:1000px)").matches ? 6 : CONTENT_PAGE_SIZE;
}

function pageHref(basePath: string, pageIndex: number) {
  return pageIndex <= 0 ? basePath : `${basePath}?page=${pageIndex + 1}`;
}

/** Three rows per page; uses real crawlable links when unfiltered so search engines discover every article. */
export function PaginatedCollection({ items, collectionKey, className, label, basePath, currentPage = 1, useUrlPagination = false }: { items: ReactNode[]; collectionKey: string; className: string; label: string; basePath?: string; currentPage?: number; useUrlPagination?: boolean }) {
  const responsiveSize = useSyncExternalStore(subscribe, pageSize, () => CONTENT_PAGE_SIZE);
  const urlMode = Boolean(useUrlPagination && basePath);
  const size = urlMode ? CONTENT_PAGE_SIZE : responsiveSize;
  return <CollectionPage key={`${collectionKey}:${size}:${urlMode ? currentPage : "client"}`} items={items} size={size} className={className} label={label} basePath={urlMode ? basePath : undefined} initialPage={urlMode ? Math.max(0, currentPage - 1) : 0} />;
}

function CollectionPage({ items, size, className, label, basePath, initialPage }: { items: ReactNode[]; size: number; className: string; label: string; basePath?: string; initialPage: number }) {
  const [requestedPage, setPage] = useState(initialPage);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(basePath ? initialPage : requestedPage, pages - 1);
  const grid = useRef<HTMLDivElement>(null);
  const go = (next: number) => {
    setPage(next);
    grid.current?.focus({ preventScroll: true });
    grid.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  return <>
    <div ref={grid} className={`${className} ${s.grid}`} role="group" tabIndex={-1} aria-label={label}>{items.slice(page * size, (page + 1) * size)}</div>
    {pages > 1 && <nav className={s.pagination} aria-label={`${label} pages`}>
      <span className={s.status} role="status" aria-live="polite">{page + 1} / {pages}</span>
      {basePath ? <>
        {page === 0
          ? <span className={s.arrow} aria-disabled="true" aria-label={`Previous ${label.toLowerCase()} page`}><ArrowLeftIcon size={21} aria-hidden="true" /></span>
          : <Link className={s.arrow} href={pageHref(basePath, page - 1)} aria-label={`Previous ${label.toLowerCase()} page`}><ArrowLeftIcon size={21} aria-hidden="true" /></Link>}
        <span className={s.pages}>
          {Array.from({ length: pages }, (_, index) => (
            <Link key={index} className={s.pageLink} href={pageHref(basePath, index)} aria-current={index === page ? "page" : undefined} aria-label={`${label} page ${index + 1}`}>{index + 1}</Link>
          ))}
        </span>
        {page >= pages - 1
          ? <span className={s.arrow} aria-disabled="true" aria-label={`Next ${label.toLowerCase()} page`}><ArrowRightIcon size={21} aria-hidden="true" /></span>
          : <Link className={s.arrow} href={pageHref(basePath, page + 1)} aria-label={`Next ${label.toLowerCase()} page`}><ArrowRightIcon size={21} aria-hidden="true" /></Link>}
      </> : <>
        <button className={s.arrow} type="button" aria-label={`Previous ${label.toLowerCase()} page`} onClick={() => go(page - 1)} disabled={page === 0}><ArrowLeftIcon size={21} aria-hidden="true" /></button>
        <button className={s.arrow} type="button" aria-label={`Next ${label.toLowerCase()} page`} onClick={() => go(page + 1)} disabled={page === pages - 1}><ArrowRightIcon size={21} aria-hidden="true" /></button>
      </>}
    </nav>}
  </>;
}
