"use client";

import { useId, useState, type ReactNode } from "react";
import { CalendarBlankIcon, GameControllerIcon, MagnifyingGlassIcon, TrophyIcon } from "@phosphor-icons/react";
import { esportsIsoDay, esportsTimeZone } from "@/lib/esports/date-time";
import { EsportsArtworkImage } from "../esports-artwork-image";
import { EsportsSelect } from "../esports-select";
import { StudioEditorCard } from "./studio-editor-ui";
import s from "./studio.module.css";
import styles from "./studio-editor-ui.module.css";

type Datum = { label: string; value: ReactNode };
type MatchCard = {
  label: string;
  number?: number;
  title: string;
  state: string;
  date?: string | null;
  winner?: { name: string; logo?: string; background?: string };
  points?: number | null;
  facts?: Datum[];
  scores?: Datum[];
  actions: ReactNode;
  completed?: boolean;
};
const matchDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: esportsTimeZone });

export function StudioMatchCard({ label, number, title, state, date, winner, points, facts, scores, actions, completed }: MatchCard) {
  const day = date ? esportsIsoDay(date) : "";
  return <article className={styles.matchCard} aria-label={label} data-completed={completed || undefined}>
    <header className={styles.matchHeader}>
      <div>
        {number !== undefined && <span className={styles.matchNumber}>Match {String(number).padStart(2, "0")}</span>}
        <strong title={title}>{title}</strong>
      </div>
      <span className={styles.matchState}>{state}</span>
    </header>
    {winner && <div className={styles.matchWinner}>
      <span className={styles.matchLogo}>
        {winner.logo ? <EsportsArtworkImage src={winner.logo} alt="" width={40} height={40} style={{ background: winner.background }}/>
          : <TrophyIcon size={20} aria-hidden="true"/>}
      </span>
      <div className={styles.matchTeam}><span>Winner</span><strong title={winner.name}>{winner.name}</strong></div>
      <dl className={styles.matchTotal}><dt>Total points</dt><dd>{points ?? "—"}</dd></dl>
    </div>}
    {scores?.length ? <dl className={styles.matchScores}>{scores.map(score => <div key={score.label}>
      <dt>{score.label}</dt><dd>{score.value ?? "—"}</dd>
    </div>)}</dl> : null}
    {(day || Boolean(facts?.length)) && <div className={styles.matchContext}>
      {day && <time dateTime={date ?? undefined}><CalendarBlankIcon size={15} aria-hidden="true"/>{matchDate.format(new Date(day + "T00:00:00+05:30"))}</time>}
      {facts?.length ? <dl>{facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl> : null}
    </div>}
    <footer className={styles.matchActions}>{actions}</footer>
  </article>;
}

export type StudioMatchEntry = MatchCard & { id: string; result: boolean };

export function StudioMatchGrid({ entries, empty }: { entries: StudioMatchEntry[]; empty: string }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const searchId = useId();
  const search = query.trim().toLowerCase();
  const visible = entries.filter(entry => (view === "all" || (view === "results") === entry.result) &&
    `${entry.label} ${entry.title} ${entry.winner?.name ?? ""}`.toLowerCase().includes(search));
  return <StudioEditorCard title="Match records" actions={<span className={styles.matchCount} aria-live="polite">{visible.length} of {entries.length}</span>}>
    {entries.length > 0 && <div className={styles.matchFilters}>
      <div>
        <label htmlFor={searchId}>Find a match</label>
        <div className={styles.matchSearch}><MagnifyingGlassIcon size={17} aria-hidden="true"/>
          <input id={searchId} type="search" placeholder="Match number, map or winner" value={query} onChange={event => setQuery(event.target.value)}/>
        </div>
      </div>
      <EsportsSelect label="Result status" value={view} onValueChange={setView} options={[
        { value: "all", label: "All matches" }, { value: "results", label: "Result recorded" }, { value: "pending", label: "Awaiting result" },
      ]}/>
    </div>}
    {visible.length ? <div className={styles.matchGrid} aria-label="Stage match cards">{visible.map(({ id, ...entry }) => <StudioMatchCard key={id} {...entry}/>)}</div>
      : <div className={styles.matchEmpty}><GameControllerIcon size={22} aria-hidden="true"/><p>{entries.length ? "No matches found. Update the search or result filter." : empty}</p></div>}
  </StudioEditorCard>;
}

export function StudioStageOverview({ picker, controls, stats, action, note }: {
  picker?: ReactNode; controls?: ReactNode; stats?: ReactNode; action?: ReactNode; note?: ReactNode;
}) {
  return <section className={[s.stageManager, styles.stageOverview].join(" ")} aria-label="Selected stage">
    {(picker || action || stats) && <div className={styles.stageToolbar}>
      {(picker || action) && <div className={styles.stagePickerGroup}>
        {picker && <div className={styles.stageSelect}>{picker}</div>}
        {action}
      </div>}
      {stats && <div className={styles.stageStats}>{stats}</div>}
    </div>}
    {controls && <div className={styles.stageSummary}><div className={styles.stageActions}>{controls}</div></div>}
    {note && <div className={styles.stageNote}>{note}</div>}
  </section>;
}
