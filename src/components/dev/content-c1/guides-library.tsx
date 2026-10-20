"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, ClockIcon, CubeIcon, FunnelSimpleIcon, MagnifyingGlassIcon, MicrophoneIcon, SparkleIcon, TrophyIcon, XIcon } from "@phosphor-icons/react";
import { guideHomeBriefs } from "./guide-home-briefs";
import { initialLibraryFilters, selectGuidePage, type GuideBrief, type LibraryFilters } from "./guide-library-model";
import h from "./guides-home.module.css";
import { LibrarySelect } from "./library-select";

const topics = ["All", "Minecraft", "Creator", "Esports"] as const;

function GuideCard({ brief }: { brief: GuideBrief }) {
  const Icon = brief.topic === "Minecraft" ? CubeIcon : brief.topic === "Creator" ? MicrophoneIcon : TrophyIcon;
  return <article className={h.card} data-tone={brief.tone}>
    <div className={h.cardBand}><span>{brief.topic}</span><span>Brief only</span></div>
    <div className={h.cardFace}>
      <div className={h.cardMedia} aria-hidden="true"><span className={h.mediaTile}><Icon size={39} weight="duotone" /></span><span className={h.mediaLines}><i /><i /><i /></span><span className={h.mediaSpark}><SparkleIcon size={19} /></span></div>
      <div className={h.cardCopy}><span className={h.focus}>{brief.focus}</span><h3>{brief.title}</h3><p>{brief.summary}</p></div>
    </div>
    <div className={h.cardFooter}><span><ClockIcon size={15} aria-hidden="true" />{brief.preview ? "Outline available" : "Article not written"}</span>{brief.preview ? <Link href="/dev/content-c1/guide" aria-label={`Preview outline: ${brief.title}`}>Preview <ArrowUpRightIcon size={16} aria-hidden="true" /></Link> : <span className={h.planned}>Planned</span>}</div>
  </article>;
}

export function GuidesLibrary({ topicOnly }: { topicOnly?: "Minecraft" } = {}) {
  const defaults: LibraryFilters = { ...initialLibraryFilters, topic: topicOnly ?? "All" };
  const [filters, setFilters] = useState<LibraryFilters>(defaults);
  const results = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const page = selectGuidePage(topicOnly ? guideHomeBriefs.filter(brief => brief.topic === topicOnly) : guideHomeBriefs, filters);
  const hasFilters = filters.query.trim() || filters.topic !== (topicOnly ?? "All") || filters.availability !== "all" || filters.sort !== "collection";
  const update = (next: Partial<Omit<LibraryFilters, "page">>) => setFilters(previous => ({ ...previous, ...next, page: 0 }));
  const changePage = (direction: number) => {
    setFilters(previous => ({ ...previous, page: Math.max(0, Math.min(page.page + direction, page.pageCount - 1)) }));
    results.current?.focus();
  };

  return <section id="guide-library" className={h.library} aria-labelledby="guides-library-title"><div className={h.sectionInner}>
    <div className={h.sectionHeading}><div><span className={h.eyebrow}>{topicOnly ? "Minecraft guide collection" : "Choose your next chapter"}</span><h2 id="guides-library-title">{topicOnly ? "Choose your server guide." : "What would you like to learn?"}</h2></div><p>{topicOnly ? "Two planned guides. One outline to preview." : "Search the briefs or choose a topic."}<br />Up to six results per page.</p></div>
    <div className={h.libraryControls}>
      <form className={h.searchForm} role="search" aria-label={topicOnly ? "Search Minecraft guide briefs" : "Search guide briefs"} onSubmit={event => event.preventDefault()}
        onPointerDown={event => { event.currentTarget.dataset.pointerFocus = "true"; }}
        onKeyDown={event => { if (event.key === "Tab") delete event.currentTarget.dataset.pointerFocus; }}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) delete event.currentTarget.dataset.pointerFocus; }}>
        <label htmlFor="guide-search">Search the collection</label>
        <div className={h.searchField}><MagnifyingGlassIcon size={21} aria-hidden="true" /><input ref={search} id="guide-search" type="search" value={filters.query} onChange={event => update({ query: event.target.value })} placeholder={topicOnly ? "Search server setup, plugins, backups…" : "Search servers, OBS, tournaments…"} autoComplete="off" />{filters.query && <button type="button" aria-label="Clear search" onClick={() => { update({ query: "" }); search.current?.focus(); }}><XIcon size={17} aria-hidden="true" /></button>}</div>
      </form>
      <LibrarySelect id="guide-availability" label="Availability" value={filters.availability} onValueChange={availability => update({ availability })} options={[{ value: "all", label: "All briefs" }, { value: "preview", label: "Outline available" }, { value: "planned", label: "Not written yet" }]} />
      <LibrarySelect id="guide-sort" label="Sort by" value={filters.sort} onValueChange={sort => update({ sort })} options={[{ value: "collection", label: "Collection order" }, { value: "title", label: "Title A to Z" }]} />
      <div className={h.topicFilters} role="group" aria-label="Filter guides by topic"><span><FunnelSimpleIcon size={16} aria-hidden="true" />Topic</span>{(topicOnly ? [topicOnly] : topics).map(topic => <button type="button" key={topic} aria-pressed={filters.topic === topic} onClick={() => update({ topic })}>{topic === "All" ? "All topics" : topic}<span>{topic === "All" ? guideHomeBriefs.length : guideHomeBriefs.filter(brief => brief.topic === topic).length}</span></button>)}{hasFilters && <button type="button" className={h.resetFilters} onClick={() => setFilters(defaults)}>Reset filters <XIcon size={13} aria-hidden="true" /></button>}</div>
    </div>
    <div className={h.resultsBar}><h3 id="guides-results" ref={results} tabIndex={-1}>{filters.topic === "All" ? "All guide briefs" : `${filters.topic} briefs`}</h3><span role="status" aria-live="polite" aria-atomic="true">{page.total ? `Showing ${page.start}–${page.end} of ${page.total}` : "No matching briefs"}</span></div>
    <div id="guide-results-grid" className={`${h.cardGrid} ${topicOnly ? h.topicCardGrid : ""}`}>{page.items.map(brief => <GuideCard key={brief.id} brief={brief} />)}</div>
    {!page.total && <div className={h.emptyLibrary}><MagnifyingGlassIcon size={30} aria-hidden="true" /><h3>No guides match that search.</h3><p>Try a different phrase or clear the filters to see the collection.</p><button className={h.outline} type="button" onClick={() => setFilters(defaults)}>Clear search & filters <span><XIcon size={17} aria-hidden="true" /></span></button></div>}
    <nav className={h.pagination} aria-label="Guide pages"><span>Page {page.page + 1} of {page.pageCount}</span><div><button type="button" aria-label="Previous 6 guides" aria-controls="guide-results-grid" disabled={page.page === 0} onClick={() => changePage(-1)}><ArrowLeftIcon size={20} aria-hidden="true" /></button><button type="button" aria-label="Next 6 guides" aria-controls="guide-results-grid" disabled={page.page + 1 >= page.pageCount} onClick={() => changePage(1)}><ArrowRightIcon size={20} aria-hidden="true" /></button></div></nav>
  </div></section>;
}
