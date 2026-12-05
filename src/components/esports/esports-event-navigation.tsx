"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeftIcon, CaretLeftIcon, CaretRightIcon, ChartBarIcon, CoinsIcon, FlagCheckeredIcon, NewspaperIcon, SquaresFourIcon, TreeStructureIcon, TrophyIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { esportsGames, type CompletedEsportsEvent, type GameId } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import { EventLogo } from "./event-logo";
import { EsportsStudioLink } from "./esports-studio-link";
import s from "./esports-event-navigation.module.css";

import { eventSections, visibleEventSections, type EventSection } from "@/lib/esports/event-sections";
type Identity = {
  game: GameId; name: string; status: string; gameLabel?: string | null; logo?: string;
  logoVariants?: { light: string; dark: string }; primaryHeading?: boolean;
};
const tabIcons = {
  overview: SquaresFourIcon, awards: TrophyIcon, matches: FlagCheckeredIcon,
  teams: UsersThreeIcon, prizes: CoinsIcon,
  statistics: ChartBarIcon, progression: TreeStructureIcon, news: NewspaperIcon,
} satisfies Record<EventSection, typeof TrophyIcon>;

export function EsportsEventNavigation({ event, identity, activeTab, sections, onTabNavigate, mode = event?.status?"ongoing":"completed" }: {
  event?: Pick<CompletedEsportsEvent, "game" | "slug" | "status">;
  identity: Identity;
  activeTab: string; sections?: EventSection[]; mode?:"upcoming"|"ongoing"|"completed";
  onTabNavigate?: (tab: EventSection) => void;
}) {
  const pathname = usePathname();
  const chrome = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  function measure() {
    const element = nav.current;
    if (!element) return;
    const next = { start: element.scrollLeft <= 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 };
    setEdges(previous => previous.start === next.start && previous.end === next.end ? previous : next);
  }
  useEffect(() => {
    const element = nav.current;
    if (!element) return;
    function revealActive() {
      const active = element!.querySelector<HTMLElement>('[aria-current="page"]');
      if (active && element!.scrollWidth > element!.clientWidth) element!.scrollLeft = active.offsetLeft - (element!.clientWidth - active.offsetWidth) / 2;
      measure();
    }
    revealActive();
    const observer = new ResizeObserver(revealActive);
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeTab, event?.game, event?.slug]);
  useLayoutEffect(() => {
    const element = chrome.current;
    const root = element?.closest<HTMLElement>("[data-event-detail-root]");
    if (!element || !root) return;
    const measure = () => root.style.setProperty("--event-chrome-height", `${element.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); root.style.removeProperty("--event-chrome-height"); };
  }, []);
  function scroll(direction: number) {
    const element = nav.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  const Heading = identity.primaryHeading ? "h1" : "span";
  const tabs = sections ? eventSections.filter(([tab]) => sections.includes(tab)) : visibleEventSections(mode);
  const gameLabel = identity.gameLabel || esportsGames.find(game => game.id === identity.game)?.label;
  return <div className={s.chrome} ref={chrome} data-event-chrome>
    <header className={s.identity} aria-label="Event identity">
      <Link className={s.back} href={esportsHref(identity.game, mode === "completed" ? "events" : "ongoing")}
        aria-label="Back to events" title="Back to events" prefetch={false}><ArrowLeftIcon size={17} aria-hidden="true"/></Link>
      {identity.logo && <span className={s.logo}><EventLogo src={identity.logo} variants={identity.logoVariants} width={34} height={34}/></span>}
      <Heading className={s.eventTitle} title={identity.name}>{identity.name}</Heading>
      <div className={s.context}><span>{gameLabel}</span><strong data-live={identity.status === "Live now" || undefined}>{identity.status}</strong></div>
      {event && <EsportsStudioLink eventId={event.slug} game={identity.game} className={`${s.control} ${s.editEvent}`}/>}
    </header>
    <div className={s.navigation}>
    <button className={s.scrollButton} type="button" aria-label="Show previous event sections" aria-controls="esports-event-menu" disabled={edges.start} onClick={() => scroll(-1)}><CaretLeftIcon size={19} aria-hidden="true" /></button>
    <nav ref={nav} id="esports-event-menu" className={s.menu} aria-label="Event menu" onScroll={measure}>
      {tabs.map(([tab, label]) => {
        const Icon = tabIcons[tab];
        return <Link key={tab} className={s.control} href={{ pathname, query: { tab } }}
        onNavigate={onTabNavigate ? navigation => {
          if (tab === activeTab) return;
          navigation.preventDefault();
          onTabNavigate(tab);
        } : undefined}
          prefetch={false} scroll={false} data-transition-ignore aria-current={activeTab === tab ? "page" : undefined}>
          <Icon size={15} aria-hidden="true"/>{label}
        </Link>;
      })}
    </nav>
    <button className={s.scrollButton} type="button" aria-label="Show more event sections" aria-controls="esports-event-menu" disabled={edges.end} onClick={() => scroll(1)}><CaretRightIcon size={19} aria-hidden="true" /></button>
    </div>
  </div>;
}
