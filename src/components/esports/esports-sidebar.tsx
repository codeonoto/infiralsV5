"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ArrowUpLeftIcon, CaretLeftIcon, CaretRightIcon, DesktopIcon, DeviceMobileIcon, InfoIcon, ListIcon, XIcon } from "@phosphor-icons/react";
import { esportsGames, esportsLinks, type EsportsView, type GameId, type PreviewData } from "@/lib/esports/types";
import { BrandLogo } from "@/components/brand-logo";
import { EsportsAccountControls } from "./esports-account-controls";
import { EsportsSearch } from "./esports-search";
import { EsportsStudioLink } from "./esports-studio-link";
import { EsportsThemeSettings } from "./esports-theme-settings";
import type { EsportsAccent } from "@/lib/esports/accent-color";
import type { EsportsColorMode, EsportsColorModePreference } from "@/lib/esports/accent-color";
import { esportsHref } from "@/lib/esports/section-navigation";
import s from "./esports-sidebar.module.css";

const platforms = [
  { label: "Mobile", icon: DeviceMobileIcon, games: ["bgmi", "pubgm", "ffmax", "codm"] },
  { label: "PC", icon: DesktopIcon, games: ["valorant", "cs2", "pubg"] },
];

export function EsportsSidebar({ game, onSelectGame, onWarmGame, collapsed, onToggle, accent, onAccentChange, colorMode, colorModePreference, onColorModeChange }: { game: GameId; onSelectGame: (game: GameId) => void; onWarmGame?: (game: GameId) => void; collapsed: boolean; onToggle: () => void; activeView?: EsportsView|null; accent: EsportsAccent; onAccentChange: (color: EsportsAccent) => void; colorMode: EsportsColorMode; colorModePreference: EsportsColorModePreference; onColorModeChange: (mode: EsportsColorModePreference) => void }) {
  return <aside className={s.rail} aria-label="Esports sidebar" data-esports-sidebar="true" data-collapsed={collapsed} onKeyDown={event => { if (event.key === "Escape" && !collapsed) onToggle(); }}>
    <span className={s.railDivider} aria-hidden="true"><svg width="22" height="42" viewBox="0 0 22 42"><path d="M 21.5 0 A 21 21 0 0 0 21.5 42" /></svg></span>
    <span className={s.brandDivider} aria-hidden="true" />
    <Link className={s.brand} href={esportsHref(game)} aria-label="INFIRALS Esports home"><span className={s.brandLockup}><span className={s.brandStamp}><BrandLogo decorative /></span><span className={s.brandWord}>INFIRALS<small>ESPORTS</small></span></span></Link>
    <div className={s.scrollArea} id="esports-game-navigation">
      {platforms.map(platform => {
        const PlatformIcon = platform.icon;
        return <nav className={s.platform} aria-label={`${platform.label} games`} key={platform.label}>
          <div className={s.platformHeading} data-active={platform.games.includes(game)}><span className={s.platformIcon}><PlatformIcon size={21} aria-hidden="true" /></span><span>{platform.label}</span></div>
          <div className={s.games}>{esportsGames.filter(item => platform.games.includes(item.id)).map(item => <button key={item.id} onMouseEnter={()=>onWarmGame?.(item.id)} onFocus={()=>onWarmGame?.(item.id)} onClick={() => onSelectGame(item.id)} aria-pressed={game === item.id} aria-label={item.label} title={item.label}><span className={s.gameName}>{item.label}</span><span className={s.gameShort}>{item.short}</span></button>)}</div>
        </nav>;
      })}
    </div>
    <div className={s.themeSection}><EsportsThemeSettings accent={accent} onChange={onAccentChange} collapsed={collapsed} onExpand={onToggle} colorMode={colorMode} onColorModeChange={onColorModeChange} colorModePreference={colorModePreference} /></div>
    <nav className={s.utilities} aria-label="INFIRALS links"><EsportsStudioLink iconClassName={s.utilityIcon}/><Link href="/esports/about" aria-label="About Esports"><span className={s.utilityIcon}><InfoIcon size={18} aria-hidden="true" /></span><span>About Esports</span></Link><Link href="/" aria-label="Back to INFIRALS website"><span className={s.utilityIcon}><ArrowUpLeftIcon size={18} aria-hidden="true" /></span><span>Back to site</span></Link></nav>
    <button className={s.collapseToggle} type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} aria-controls="esports-game-navigation" title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <CaretRightIcon size={17} weight="bold" aria-hidden="true" /> : <CaretLeftIcon size={17} weight="bold" aria-hidden="true" />}</button>
  </aside>;
}

export function EsportsMobileDrawer({ game, onSelectGame, activeView, accent, onAccentChange, colorMode, colorModePreference, onColorModeChange, data, contentMode }: Omit<ComponentProps<typeof EsportsSidebar>, "collapsed" | "onToggle"> & { data: PreviewData; contentMode: "empty" | "data" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const activeSection = activeView === "event" || activeView === "match" ? "past" : activeView;
  function closeDrawer() { dialog.current?.close(); }
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = () => { if (desktop.matches) dialog.current?.close(); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => { root.style.overflow = previousOverflow; desktop.removeEventListener("change", closeOnDesktop); };
  }, [open]);
  return <div className={s.mobileNavigation}>
    <button className={s.drawerTrigger} type="button" aria-label="Open esports navigation" aria-haspopup="dialog" aria-expanded={open} aria-controls="esports-mobile-drawer" onClick={() => { dialog.current?.showModal(); setOpen(true); }}><ListIcon size={25} aria-hidden="true" /></button>
    <dialog ref={dialog} id="esports-mobile-drawer" className={s.drawer} aria-labelledby="esports-drawer-title" onClose={() => setOpen(false)} onClick={event => {
      if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDrawer();
      } else if ((event.target as Element).closest("a")) closeDrawer();
    }}>
      <div className={s.drawerHeader}><Link className={s.drawerBrand} href={esportsHref(game)}><span className={s.brandLockup}><span className={s.brandStamp}><BrandLogo decorative /></span><span className={s.brandWord} id="esports-drawer-title">INFIRALS<small>ESPORTS</small></span></span></Link><button className={s.drawerClose} type="button" aria-label="Close esports navigation" onClick={closeDrawer} autoFocus><XIcon size={23} aria-hidden="true" /></button></div>
      <div className={s.drawerBody}>
        <EsportsSearch key={game} game={game} data={data} onNavigate={closeDrawer} />
        <nav className={s.drawerSections} aria-label="Esports sections">{esportsLinks.filter(section=>(section.view!=="lineups"||game==="bgmi")&&(section.view!=="rankings"||data.rankings?.some(board=>board.game===game&&board.rows.length>0))).map(section => <Link key={section.view} href={esportsHref(game, section.view === "live" ? "" : section.view === "past" ? "events" : section.view, { canvas: contentMode })} aria-current={activeSection === section.view ? "page" : undefined}>{section.label}<CaretRightIcon size={16} aria-hidden="true" /></Link>)}</nav>
        {platforms.map(platform => { const PlatformIcon = platform.icon; return <section className={s.drawerPlatform} aria-label={`${platform.label} games`} key={platform.label}><h2><PlatformIcon size={18} aria-hidden="true" />{platform.label} games</h2><div className={s.drawerGames}>{esportsGames.filter(item => platform.games.includes(item.id)).map(item => <button key={item.id} type="button" aria-pressed={game === item.id} onClick={() => { onSelectGame(item.id); closeDrawer(); }}>{item.label}<CaretRightIcon size={16} aria-hidden="true" /></button>)}</div></section>; })}
        <div className={s.drawerAppearance}><EsportsThemeSettings accent={accent} onChange={onAccentChange} collapsed={false} onExpand={() => {}} colorMode={colorMode} colorModePreference={colorModePreference} onColorModeChange={onColorModeChange} /></div>
        <nav className={s.drawerUtilities} aria-label="INFIRALS links"><EsportsStudioLink/><Link href="/esports/about"><InfoIcon size={18} aria-hidden="true" />About Esports</Link><Link href="/"><ArrowUpLeftIcon size={18} aria-hidden="true" />Back to site</Link></nav>
      </div>
    </dialog>
  </div>;
}

export function EsportsSectionBar({ game, view, contentMode = "data", data, accent, colorMode, mobileMenu }: { game: GameId; view: EsportsView|null; contentMode?: "empty" | "data"; data: PreviewData; accent: EsportsAccent; colorMode: EsportsColorMode; mobileMenu?: ReactNode }) {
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
  const activeView = view === "event" || view === "match" ? "live" : view;
  return <header ref={header} className={s.topBar} data-esports-section-bar="true">
    {mobileMenu}
    <nav className={s.sectionLinks} aria-label="Esports sections">{esportsLinks.filter(section=>(section.view!=="lineups"||game==="bgmi")&&(section.view!=="rankings"||data.rankings?.some(board=>board.game===game&&board.rows.length>0))).map(section => <Link key={section.view} href={esportsHref(game,section.view === "live" ? "" : section.view === "past" ? "events" : section.view,{canvas:contentMode})} aria-current={activeView === section.view ? "page" : undefined}>{section.label}</Link>)}</nav>
    <EsportsSearch key={game} game={game} data={data} />
    <EsportsAccountControls accent={accent} colorMode={colorMode} />
  </header>;
}
