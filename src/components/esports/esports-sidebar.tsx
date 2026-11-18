"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Popover } from "radix-ui";
import { Suspense, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpLeftIcon, BroadcastIcon, CalendarBlankIcon, CaretDownIcon, FlagCheckeredIcon, HouseIcon, InfoIcon, MagnifyingGlassIcon, NewspaperIcon, PaletteIcon, RankingIcon, SquaresFourIcon, TrophyIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { esportsGames, esportsLinks, esportsPlatforms, type EsportsView, type GameId, type PreviewData } from "@/lib/esports/types";
import { esportsHref, gameSelectionHref } from "@/lib/esports/section-navigation";
import type { EsportsAccent, EsportsColorMode } from "@/lib/esports/accent-color";
import { BrandLogo } from "@/components/brand-logo";
import { EsportsAccountControls } from "./esports-account-controls";
import { EsportsSearch } from "./esports-search";
import { EsportsStudioLink } from "./esports-studio-link";
import { EsportsThemeSettings } from "./esports-theme-settings";
import { EsportsLocalClock } from "./esports-local-clock";
import { EsportsUtilityLink } from "./esports-utility-link";
import s from "./esports-sidebar.module.css";

function hasRankings(data: PreviewData, game: GameId) {
  return Boolean(data.rankings?.some(board => board.game === game && board.rows.length > 0));
}

const hubShortcuts = [
  { label: "News", href: "/esports#esports-headlines", icon: NewspaperIcon },
  { label: "Tournaments", href: "/esports#esports-events", icon: CalendarBlankIcon },
  { label: "Results", href: "/esports?events=completed#esports-events", icon: TrophyIcon },
] as const;

function watchHubHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
  };
}

export function EsportsHubLinks({ active, onSelect }: { active?: string; onSelect?: (label: string) => void }) {
  return <nav className={s.hubShortcuts} aria-label="Esports sections">
    {hubShortcuts.map(({ label, href, icon: Icon }) => <Link key={label} href={href} prefetch={false} data-transition-ignore
      aria-label={label} title={label} aria-current={active === label ? "location" : undefined}
      onClick={() => onSelect?.(label)}><Icon size={16} aria-hidden="true" /><span>{label}</span></Link>)}
  </nav>;
}

function ActiveHubLinks() {
  const events = useSearchParams().get("events");
  const hash = useSyncExternalStore(watchHubHash, () => window.location.hash, () => "");
  const [selection, setSelection] = useState<{ label: string; hash: string; events: string | null }>();
  const hashSelection = hash === "#esports-headlines" ? "News" : hash === "#esports-events" ? "Tournaments" : undefined;
  const active = selection?.hash === hash && selection.events === events ? selection.label
    : events === "completed" ? "Results" : events ? "Tournaments" : hashSelection;
  return <EsportsHubLinks active={active} onSelect={label => setSelection({ label, hash, events })} />;
}

function SectionLinks({ game, view, data, pathname, ongoingEvent }: {
  game?: GameId; view: EsportsView | null; data: PreviewData; pathname: string; ongoingEvent: boolean;
}) {
  if (!game) return <Suspense fallback={<EsportsHubLinks />}><ActiveHubLinks /></Suspense>;
  return <GameSections key={pathname} game={game} view={view} data={data} ongoingEvent={ongoingEvent} />;
}

const sectionIcons = {
  live: BroadcastIcon, ongoing: CalendarBlankIcon, past: FlagCheckeredIcon,
  rankings: RankingIcon, lineups: UsersThreeIcon, news: NewspaperIcon,
};

function GameSections({ game, view, data, ongoingEvent }: {
  game: GameId; view: EsportsView | null; data: PreviewData; ongoingEvent: boolean;
}) {
  const sections = esportsLinks.filter(section =>
    (section.view !== "lineups" || game === "bgmi") &&
    (section.view !== "rankings" || hasRankings(data, game)));
  const extra = game === "bgmi" ? [] : sections.filter(section => section.view === "lineups" || section.view === "news");
  const primary = sections.filter(section => !extra.some(item => item.view === section.view));
  const active = view === "event" ? (ongoingEvent ? "ongoing" : "past")
    : view === "match" ? "live" : view;
  const activeLabel = sections.find(section => section.view === active)?.label ?? "Sections";
  const detail = view === "event" ? "Event details" : view === "match" ? "Match preview" : undefined;

  function sectionLink(section: typeof sections[number]) {
    const slug = section.view === "live" ? "" : section.view === "past" ? "events" : section.view;
    const Icon = sectionIcons[section.view];
    return <Link key={section.view} href={esportsHref(game, slug)} prefetch={false} data-transition-ignore
      aria-current={active === section.view ? (detail ? "location" : "page") : undefined}>
      <Icon size={15} aria-hidden="true" /><span>{section.label}</span>
    </Link>;
  }

  return <nav className={s.gameSections} aria-label="Game sections">
    <div className={s.desktopSections}>
      {primary.map(sectionLink)}
      {extra.length > 0 && <SectionPicker label={extra.some(section => section.view === active) ? activeLabel : "More"}
        highlighted={extra.some(section => section.view === active)}>{extra.map(sectionLink)}</SectionPicker>}
      {detail && <span className={s.sectionMarker}>{detail}</span>}
    </div>
    <div className={s.compactSections}>
      <SectionPicker label={activeLabel} detail={detail} highlighted={Boolean(active)}>{sections.map(sectionLink)}</SectionPicker>
    </div>
  </nav>;
}

function SectionPicker({ label, highlighted, detail, children }: {
  label: string; highlighted?: boolean; detail?: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className={s.sectionTrigger} data-active={highlighted || undefined}
      aria-label={`Game sections: ${label}${detail ? `, ${detail}` : ""}`}>
      <span>{label}{detail && <small>{detail}</small>}</span><CaretDownIcon size={13} aria-hidden="true" />
    </Popover.Trigger>
    <Popover.Content className={s.sectionPanel} align="end" sideOffset={9} collisionPadding={10} aria-label="Choose a section"
      onClick={event => { if ((event.target as Element).closest("a")) setOpen(false); }}>
      {children}
    </Popover.Content>
  </Popover.Root>;
}

function HeaderSearch({ game, data }: { game: GameId; data: PreviewData }) {
  const [open, setOpen] = useState(false);
  return <div className={s.headerSearch}>
    <div className={s.desktopSearch}><EsportsSearch game={game} data={data} /></div>
    <div className={s.compactSearch}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger className={s.searchTrigger} aria-label="Open esports search" title="Search events or games">
          <MagnifyingGlassIcon size={19} aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Content className={s.searchPanel} sideOffset={9} collisionPadding={12} aria-label="Esports search">
          <EsportsSearch game={game} data={data} onNavigate={() => setOpen(false)} />
        </Popover.Content>
      </Popover.Root>
    </div>
  </div>;
}

function GameLinks({ pathname, selectedGame, onSelect, data }: {
  pathname: string; selectedGame?: GameId; onSelect?: () => void; data: PreviewData;
}) {
  return esportsPlatforms.map(platform => <div key={platform.label} className={s.gameGroup} role="group" aria-label={`${platform.label} games`}>
    <span className={s.platformLabel}>{platform.label}</span>
    {esportsGames.filter(item => platform.games.includes(item.id)).map(item =>
      <Link key={item.id} href={gameSelectionHref(pathname, item.id, { hasRankings: hasRankings(data, item.id) })} prefetch={false} data-transition-ignore
        onClick={onSelect} aria-current={selectedGame === item.id ? "true" : undefined}>{item.label}</Link>)}
  </div>);
}

function GamePicker({ pathname, selectedGame, data }: { pathname: string; selectedGame: GameId; data: PreviewData }) {
  const [open, setOpen] = useState(false);
  const label = esportsGames.find(item => item.id === selectedGame)?.label;
  return <div className={s.gamePicker}>
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={s.gamePickerTrigger} aria-label={`Change game, current game ${label}`}>
        <span>{label}</span><CaretDownIcon size={13} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Content className={s.gamePickerPanel} align="start" sideOffset={9} aria-label="Choose a game">
        <GameLinks pathname={pathname} selectedGame={selectedGame} data={data} onSelect={() => setOpen(false)} />
      </Popover.Content>
    </Popover.Root>
  </div>;
}

function AccentControl({ accent, onChange }: { accent: EsportsAccent; onChange: (color: EsportsAccent) => void }) {
  return <Popover.Root>
    <Popover.Trigger className={s.accentTrigger} aria-label="Accent color" title={`Accent color · ${accent}`}>
      <PaletteIcon size={18} aria-hidden="true" />
      <span className={s.accentSwatchBox} aria-hidden="true">
        <span className={s.accentSwatch} style={{ backgroundColor: accent }} />
      </span>
    </Popover.Trigger>
    <Popover.Content className={s.accentPanel} align="end" sideOffset={10} aria-label="Accent color settings">
      <EsportsThemeSettings accent={accent} onChange={onChange} />
    </Popover.Content>
  </Popover.Root>;
}

export function EsportsSectionBar({ pathname, game, selectedGame, view, data, ongoingEvent, accent, onAccentChange, colorMode, onColorModeChange }: {
  pathname: string; game: GameId; selectedGame?: GameId; view: EsportsView | null; data: PreviewData; ongoingEvent: boolean;
  accent: EsportsAccent; onAccentChange: (color: EsportsAccent) => void;
  colorMode: EsportsColorMode; onColorModeChange: (mode: EsportsColorMode) => void;
}) {
  const header = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const element = header.current;
    const workspace = element?.closest<HTMLElement>("[data-ui-theme]");
    if (!element || !workspace) return;
    const measure = () => workspace.style.setProperty("--es-topbar-height", `${element.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); workspace.style.removeProperty("--es-topbar-height"); };
  }, []);

  return <header ref={header} className={s.topBar} data-esports-section-bar="true">
    <div className={s.primaryBar}>
      <div className={s.headerIdentity}>
      <Link className={s.brand} href="/esports" prefetch={false} data-transition-ignore aria-label="INFIRALS Esports home">
        <span className={s.brandStamp}><BrandLogo decorative /></span>
        <span className={s.brandWord}>INFIRALS<small>ESPORTS</small></span>
      </Link>
      <nav className={s.utilityLinks} aria-label="INFIRALS links">
        <EsportsStudioLink />
        {process.env.NODE_ENV === "development" && <EsportsUtilityLink href="/esports/components" label="Esports Components"
          active={pathname === "/esports/components"}><SquaresFourIcon size={17} aria-hidden="true" /></EsportsUtilityLink>}
        <EsportsUtilityLink href="/esports/about" label="Esports Team Plans"><InfoIcon size={17} aria-hidden="true" /></EsportsUtilityLink>
        <EsportsUtilityLink href="/" label="INFIRALS Home"><ArrowUpLeftIcon size={17} aria-hidden="true" /></EsportsUtilityLink>
      </nav>
      <EsportsLocalClock />
      </div>
      <HeaderSearch key={selectedGame ?? "home"} game={game} data={data} />
      <EsportsAccountControls accent={accent} colorMode={colorMode} onColorModeChange={onColorModeChange}
        accentControl={<AccentControl accent={accent} onChange={onAccentChange} />} />
    </div>
    <div className={s.secondaryBar} data-game-page={selectedGame ? "true" : undefined} data-game={selectedGame}>
      <nav className={s.gameNavigation} aria-label="Esports games">
      <Link className={s.gameHome} href="/esports" prefetch={false} data-transition-ignore aria-label="Esports Home"
        title="Esports Home" aria-current={pathname === "/esports" ? "page" : undefined}>
        <HouseIcon size={17} aria-hidden="true" /><span>Home</span>
      </Link>
      {selectedGame ? <GamePicker key={selectedGame} pathname={pathname} selectedGame={selectedGame} data={data} />
        : <div className={s.gameBar}><GameLinks pathname={pathname} data={data} /></div>}
      </nav>
      <SectionLinks game={selectedGame} view={view} data={data} pathname={pathname} ongoingEvent={ongoingEvent} />
    </div>
  </header>;
}
