"use client";

import Link from "next/link";
import Image from "next/image";
import {EventLogo} from "./event-logo";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CrownIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { type GameId, type PreviewData } from "@/lib/esports/types";
import { searchEsports, type EsportsSearchEntry } from "@/lib/esports/search";
import s from "./esports-sidebar.module.css";

let searchIndexRequest: Promise<EsportsSearchEntry[]> | undefined;

function loadSearchIndex() {
  searchIndexRequest ??= fetch("/api/esports/search-index")
    .then(response => {
      if (!response.ok) throw new Error("Search index unavailable");
      return response.json() as Promise<EsportsSearchEntry[]>;
    })
    .catch(error => {
      searchIndexRequest = undefined;
      throw error;
    });
  return searchIndexRequest;
}

export function EsportsSearch({ data, onNavigate }: { game: GameId; data: PreviewData; onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [entries, setEntries] = useState(data.searchEntries);
  const [searchFailed, setSearchFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const firstResult = useRef<HTMLAnchorElement>(null);
  const term = query.trim().toLowerCase();
  const results = term ? searchEsports({ ...data, searchEntries: entries }, query) : [];
  const open = focused && Boolean(term);
  function close() { setFocused(false); }
  function focus() {
    setFocused(true);
    if (entries) return;
    setSearchFailed(false);
    void loadSearchIndex().then(setEntries, () => setSearchFailed(true));
  }

  return <form role="search" className={s.topSearch} aria-label="Esports search" onSubmit={event => {
    event.preventDefault();
    if (results[0]) { router.push(results[0].href); close(); input.current?.blur(); onNavigate?.(); }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); input.current?.focus(); close(); }
    if (event.key === "ArrowDown" && event.target === input.current && results.length) { event.preventDefault(); firstResult.current?.focus(); }
  }}>
    <label className={s.searchField}><MagnifyingGlassIcon size={18} aria-hidden="true" /><input ref={input} type="search" aria-label="Search events or games" placeholder="Search events or games" autoComplete="off" value={query} onFocus={focus} onChange={event => { setQuery(event.target.value); setFocused(true); }} /></label>
    {query && <button className={s.clearSearch} type="button" aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }}><XIcon size={16} aria-hidden="true" /></button>}
    {open && <section className={s.searchResults} aria-label="Search results"><span className={s.searchCaption}>Events & games</span>{results.length ? <ul>{results.map((result, index) => <li key={`${result.href}-${result.label}`}><Link ref={index === 0 ? firstResult : undefined} href={result.href} data-result-kind={result.kind} data-has-winner-photo={Boolean(result.winnerPhotoSrc)||undefined} onClick={() => { close(); onNavigate?.(); }}>
      <span className={s.searchResultIcon} data-image-kind={result.winnerPhotoSrc ? "photo" : "logo"} style={{background:!result.winnerPhotoSrc && result.logoTone === "light" ? "radial-gradient(ellipse at 15% 10%,color-mix(in srgb,var(--es-accent) 18%,transparent),transparent 80%),linear-gradient(145deg,#20262d,#101316)" : result.logoBackground}}>{result.winnerPhotoSrc?<Image src={result.winnerPhotoSrc} alt={result.winnerName ? `${result.winnerName}, event winners` : ""} style={{objectPosition:result.winnerPhotoPosition}} width={64} height={44} unoptimized />:<EventLogo src={result.logoSrc} variants={result.logoVariants} width={64} height={44}/>}</span>
      <span className={s.searchResultCopy}><strong>{result.label}</strong><small>{result.detail}</small></span>
      {result.kind === "event" && result.winnerPhotoSrc && <span className={s.searchEventLogo} data-logo-tone={result.logoTone} aria-hidden="true"><EventLogo src={result.logoSrc} variants={result.logoVariants} width={42} height={44}/></span>}
      {result.tags.length > 0 && <span className={s.searchResultTags}>{result.tags.map(tag => <span key={`${tag.kind}-${tag.label}`} data-tag={tag.kind} data-status={tag.kind === "status" ? tag.label : undefined}>{tag.kind === "status" && <i aria-hidden="true" />}{tag.kind === "tier" && <CrownIcon size={11} aria-hidden="true" />}{tag.label}</span>)}</span>}
    </Link></li>)}</ul> : <p role="status">{entries ? "No events or games found." : searchFailed ? "Search is unavailable." : "Loading search results…"}
      {searchFailed && <button className={s.searchRetry} type="button" onClick={focus}>Retry search</button>}
    </p>}</section>}
  </form>;
}
