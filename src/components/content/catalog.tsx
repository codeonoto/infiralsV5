"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { Select } from "radix-ui";
import { ArrowRightIcon, CaretDownIcon, CheckIcon, CubeIcon, MicrophoneIcon, TrophyIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { contentTopicCounts, filterContent, initialContentFilters } from "@/lib/content/discovery";
import { topicLabels, type ContentCard, type ContentTopic } from "@/lib/content/types";
import h from "../dev/content-c1/guides-home.module.css";
import c from "./content.module.css";
import theme from "./themes.module.css";
import { formatContentDate } from "@/lib/content/format";
import { PaginatedCollection } from "./paginated-collection";

export function ContentCatalog({ cards, kind, topic, basePath, currentPage = 1 }: { cards: ContentCard[]; kind: "guide" | "news"; topic?: ContentTopic; basePath?: string; currentPage?: number }) {
  const [filters, setFilters] = useState(initialContentFilters);
  const [searchPointer, setSearchPointer] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const items = filterContent(cards, filters);
  const counts = contentTopicCounts(cards, filters.query);
  const catalogTopic = topic ?? (kind === "news" ? "esports" : "minecraft");
  const prefix = kind === "guide" ? "guide" : "news";
  const isUnfiltered = !filters.query.trim() && filters.topic === initialContentFilters.topic && filters.sort === initialContentFilters.sort;
  const reset = () => { setFilters(initialContentFilters); search.current?.focus(); };
  return <section id={kind === "guide" ? "guide-library" : "news-feed"} className={`${h.library} ${c.catalog} ${theme.theme} ${kind === "news" ? c.newsCatalog : ""}`} data-topic={catalogTopic} aria-labelledby={`${prefix}-library-title`}><div className={h.sectionInner}>
    <div className={h.sectionHeading}><div><span className={h.eyebrow}>{kind === "guide" ? "Choose your next chapter" : "Latest stories"}</span><h2 id={`${prefix}-library-title`}>{kind === "guide" ? "What would you like to learn?" : "News & updates"}</h2></div></div>
    <div className={`${h.libraryControls} ${c.catalogControls}`}>
      <form className={h.searchForm} role="search" data-pointer-focus={searchPointer} onPointerDown={() => setSearchPointer(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchPointer(false); }} onSubmit={event => event.preventDefault()}>
        <label htmlFor={`${prefix}-search`}>Search the collection</label><div className={h.searchField}><MagnifyingGlassIcon size={21} aria-hidden="true" /><input className={c.searchInput} id={`${prefix}-search`} ref={search} type="search" value={filters.query} onChange={event => setFilters({ ...filters, query: event.target.value })} autoComplete="off" />{filters.query && <button aria-label="Clear search" type="button" onClick={() => { setFilters({ ...filters, query: "" }); search.current?.focus(); }}><XIcon size={17} aria-hidden="true" /></button>}</div>
      </form>
      <div className={c.sortField}><label htmlFor={`${prefix}-sort`}>Sort by</label><Select.Root value={filters.sort} onValueChange={sort => setFilters({ ...filters, sort: sort as "latest" | "title" })}><Select.Trigger id={`${prefix}-sort`} className={c.sortTrigger} aria-label="Sort by"><Select.Value>{filters.sort === "latest" ? "Latest" : "Title A to Z"}</Select.Value><Select.Icon><CaretDownIcon size={16} aria-hidden="true" /></Select.Icon></Select.Trigger><Select.Portal><Select.Content className={`${c.sortMenu} ${theme.theme}`} data-topic={catalogTopic} position="popper" sideOffset={8} align="end"><Select.Viewport>{[{ value: "latest", label: "Latest" }, { value: "title", label: "Title A to Z" }].map(option => <Select.Item className={c.sortOption} value={option.value} key={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator><CheckIcon size={16} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root></div>
      <div className={`${h.topicFilters} ${c.topicFilters}`} role="group" aria-label="Filter by topic">{(["all", ...Array.from(new Set(cards.map(card=>card.topic)))] as const).map(value => <button className={theme.theme} data-topic={value === "all" ? catalogTopic : value} key={value} type="button" aria-pressed={filters.topic === value} onClick={() => setFilters({ ...filters, topic: value })}>{value === "all" ? "All topics" : cards.find(card=>card.topic===value)?.topicLabel??topicLabels[value]??value}<span className={c.topicCount}>{counts[value]}</span></button>)}<button type="button" className={h.resetFilters} onClick={reset}>Reset filters</button></div>
    </div><p className={c.resultAnnouncement} role="status" aria-live="polite" aria-atomic="true">{items.length} {items.length === 1 ? "result" : "results"}</p>
    <PaginatedCollection className={`${h.cardGrid} ${c.catalogGrid}`} label={kind === "guide" ? "Guides" : "News"} collectionKey={JSON.stringify(filters)} basePath={basePath} currentPage={currentPage} useUrlPagination={isUnfiltered} items={items.map(card => <ContentCardView key={card.id} card={card} />)} />
    {!items.length && <div className={h.emptyLibrary}><h3>No {kind === "guide" ? "guides" : "stories"} match that search.</h3><p>Try a different phrase or clear the filters.</p><button className={h.outline} type="button" onClick={reset}>Clear search &amp; filters</button></div>}
  </div></section>;
}
export function ContentCardView({ card }: { card: ContentCard }) {
  const displayDate = card.coverageDate ? card.coverageDate + "T12:00:00+05:30" : card.publishedAt;
  const Icon = card.topic === "minecraft" ? CubeIcon : card.topic === "creator" ? MicrophoneIcon : TrophyIcon;
  return <article className={`${h.card} ${c.topicCard} ${theme.theme}`} data-topic={card.topic} data-article-id={card.id} style={card.accent?{"--content-custom-accent":card.accent,"--content-accent":`var(--content-custom-resolved,${card.accent})`,"--article-color":card.accent} as CSSProperties:undefined}><div className={h.cardBand}><span>{card.topicLabel??topicLabels[card.topic]??card.topic}</span><span>{card.format === "weekly-roundup" ? "Weekly roundup" : card.kind === "guide" ? "Guide" : "News"}</span></div><div className={h.cardFace}><div className={`${h.cardMedia} ${card.hero ? c.coverMedia : ""}`} aria-hidden="true">{card.hero ? <Image src={card.hero.src} width={card.hero.width} height={card.hero.height} alt="" loading="lazy" unoptimized style={card.coverStyle}/> : <span className={h.mediaTile}><Icon size={39} weight="duotone" /></span>}</div><div className={h.cardCopy}><h3><Link href={card.path}>{card.title}</Link></h3><p>{card.summary}</p></div></div><div className={h.cardFooter} style={card.kind === "guide" ? { justifyContent: "flex-end" } : undefined}>{card.kind === "news" && displayDate ? <time dateTime={card.id === "N-ES-BMSD-2026" ? "2026-10-18" : displayDate}>{formatContentDate(card.id === "N-ES-BMSD-2026" ? "2026-10-18T00:00:00+05:30" : displayDate)}</time> : null}<Link className={c.readLink} href={card.path} aria-label={`Read: ${card.title}`}>Read <span className={c.actionIcon}><ArrowRightIcon size={16} aria-hidden="true" /></span></Link></div></article>;
}
