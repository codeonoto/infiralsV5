"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import {
  ArrowLeftIcon, ArrowUpIcon, ArticleIcon, BroadcastIcon, ClockCounterClockwiseIcon, GameControllerIcon, ShieldCheckIcon,
  SlidersHorizontalIcon, TableIcon, TrophyIcon, UsersThreeIcon,
} from "@phosphor-icons/react";
import { StudioEditorCard, StudioEditorCardGrid, StudioEditorFacts } from "./studio-editor-ui";
import { EsportsTooltip } from "../esports-tooltip";
import { esportsGames, type GameId } from "@/lib/esports/types";
import nav from "./studio-navigation-control.module.css";
import s from "./studio.module.css";
import workbench from "./studio-workbench.module.css";

export const studioEventSections = [
  { id: "matches", label: "Matches", icon: GameControllerIcon, tone: "green" },
  { id: "broadcasts", label: "Broadcasts", icon: BroadcastIcon, tone: "orange" },
  { id: "live", label: "Live Feed", icon: BroadcastIcon, tone: "orange" },
  { id: "event", label: "Event details", icon: SlidersHorizontalIcon, tone: "blue" },
  { id: "teams", label: "Teams & rosters", icon: UsersThreeIcon, tone: "purple" },
  { id: "points", label: "Points table", icon: TableIcon, tone: "blue" },
  { id: "awards", label: "Awards", icon: TrophyIcon, tone: "purple" },
  { id: "statistics", label: "Statistics", icon: UsersThreeIcon, tone: "blue" },
  { id: "coverage", label: "Coverage", icon: ArticleIcon, tone: "blue" },
  { id: "history", label: "History", icon: ClockCounterClockwiseIcon, tone: "blue" },
  { id: "access", label: "Editor access", icon: ShieldCheckIcon, tone: "orange" },
] as const;
export type StudioEventSection = typeof studioEventSections[number]["id"];

export function StudioEventCommand({ game, name, status, attention, onBack, busy, actions }: {
  game?: GameId; name: string; status: string; attention?: boolean; onBack: () => void; busy?: boolean;
  actions?: ReactNode;
}) {
  const gameLabel = esportsGames.find(item => item.id === game)?.label;
  return <div className={[s.eventContext, workbench.command].join(" ")}>
    <div className={workbench.commandRow}>
      <div className={workbench.commandIdentity}>
        <EsportsTooltip content="Back to events"><button type="button" className={nav.control} data-icon-only="true" aria-label="Back to events" onClick={onBack} disabled={busy}>
          <ArrowLeftIcon size={18} aria-hidden="true"/>
        </button></EsportsTooltip>
        <h2 id="studio-active-event" tabIndex={-1}>{name}</h2>
        {gameLabel && <span className={workbench.commandGame} data-studio-event-game="">{gameLabel}</span>}
      </div>
      <div className={workbench.commandActions}>
        <span className={workbench.commandStatus} role="status" data-attention={attention}>{status}</span>
        {actions}
      </div>
    </div>
  </div>;
}

export function StudioEventNavigation({ section, sectionIds, busy, onChange, backToTop }: {
  section: StudioEventSection; sectionIds: readonly StudioEventSection[];
  busy?: boolean; onChange: (section: StudioEventSection) => void; backToTop?: boolean;
}) {
  const selected = useRef<HTMLButtonElement>(null);
  const previous = useRef(section);
  useEffect(() => {
    const changed = previous.current !== section;
    previous.current = section;
    const button = selected.current;
    const row = button?.parentElement;
    if (!row || !button) return;
    const tab = button.getBoundingClientRect(), frame = row.getBoundingClientRect();
    if (tab.right > frame.right) row.scrollLeft += tab.right - frame.right;
    else if (tab.left < frame.left) row.scrollLeft += tab.left - frame.left;
    const bars = row.closest("[data-studio-event-bars]");
    if (changed && bars && bars.getBoundingClientRect().top <= 0) {
      row.closest("[data-studio-workbench]")?.querySelector("#studio-editor-section")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [section, busy]);
  return <div className={workbench.editorBar} data-studio-event-navigation="">
    <nav className={[s.workspaceTabs, workbench.editorMenu].join(" ")} aria-label="Event editor sections">
      {studioEventSections.filter(item => sectionIds.includes(item.id)).map(item =>
        <button ref={section === item.id ? selected : undefined} className={nav.control} type="button" key={item.id}
          disabled={busy} aria-current={section === item.id ? "page" : undefined} onClick={() => onChange(item.id)}>
          <item.icon size={16} aria-hidden="true"/>{item.label}
        </button>
      )}
    </nav>
    {backToTop && <EsportsTooltip content="Back to top"><button className={nav.control} data-icon-only="true" type="button"
      aria-label="Back to top" onClick={event => {
        const studio = event.currentTarget.closest("[data-studio-workbench]");
        studio?.scrollIntoView({ block: "start", behavior: "instant" });
        studio?.querySelector<HTMLElement>("#studio-active-event")?.focus({ preventScroll: true });
      }}><ArrowUpIcon size={17} aria-hidden="true"/></button></EsportsTooltip>}
  </div>;
}

export function StudioEventAccess({ game, eventName, canLeave }: { game: GameId; eventName: string; canLeave: () => boolean }) {
  return <StudioEditorCardGrid wide>
    <StudioEditorCard title="Event scope">
      <StudioEditorFacts items={[{label:"Event",value:eventName},{label:"Game",value:esportsGames.find(item => item.id === game)?.label}]}/>
      <p>Use an event assignment when an editor only needs access to this tournament.</p>
    </StudioEditorCard>
    <StudioEditorCard title="Workspace roles">
      <p>Review editor roles, game and event assignments, and access history in the admin dashboard.</p>
      <div><Link className={nav.control} data-studio-action="" data-emphasis="primary" href="/admin?section=access"
        onClick={event => { if (!canLeave()) event.preventDefault(); }}>
        <ShieldCheckIcon size={17} aria-hidden="true"/>Manage workspace access
      </Link></div>
    </StudioEditorCard>
  </StudioEditorCardGrid>;
}
