"use client";

import { useEffect, useState } from "react";
import { ArrowUpRightIcon, CalendarBlankIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { studioEventGameLabels as gameLabels, studioEventPhases as phases, studioEventPage, type StudioEventEntry, type StudioEventPage } from "@/lib/esports/studio-events-directory";
import type { GameId } from "@/lib/esports/types";
import { FrontPageImage } from "../front-page-image";
import { EsportsSelect } from "../esports-select";
import { EsportsContentSkeleton } from "../esports-content-skeleton";
import { StudioEditorButton } from "./studio-editor-ui";
import home from "../esports-front-page.module.css";
import styles from "./studio-workbench.module.css";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});

function formatDate(value: string | null | undefined) {
  return value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : undefined;
}

export function StudioEventLibrary({ entries, game, onOpen, onCreate, busy, readOnly, partial, remote, initialPage }: {
  entries: StudioEventEntry[];
  game: GameId | null;
  onOpen: (event: StudioEventEntry) => void;
  onCreate?: () => void;
  busy: boolean;
  readOnly: boolean;
  partial: boolean;
  remote?: boolean;
  initialPage?: StudioEventPage;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StudioEventEntry["status"] | "all">("all");
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<{ key: string; result?: StudioEventPage; error?: string } | null>(null);
  const key = new URLSearchParams({ ...(game ? { game } : {}), q: query, status, page: String(page) }).toString();
  const current = response?.key === key ? response : null;
  const seeded = initialPage && !query && status === "all" && page === 1 ? initialPage : undefined;
  const result = remote ? current?.result ?? seeded : studioEventPage(entries, { game, query, status, page });
  useEffect(() => {
    if (!remote || seeded || current) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetch(`/api/admin/esports/events?${key}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        if (!controller.signal.aborted) setResponse({ key, result: data });
      }).catch(error => { if (!controller.signal.aborted) setResponse({ key, error: error.message }); });
    }, query ? 180 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [remote, seeded, current, key, query]);
  const visible = result?.entries ?? [], currentPage = result?.page ?? 1, pageCount = result?.pageCount ?? 1;

  return <div className={`${home.page} ${styles.library}`} data-esports-home>
    <div className={home.inner}>
      <section className={styles.librarySection} aria-labelledby="studio-events-title">
        <header className={`${home.sectionHeader} ${styles.libraryHeader}`}>
          <h2 id="studio-events-title" tabIndex={-1}>Events</h2>
          {onCreate && <StudioEditorButton emphasis="primary" onClick={onCreate} disabled={busy || readOnly}>
            <PlusIcon size={17} aria-hidden="true"/>New event
          </StudioEditorButton>}
        </header>
        {(result?.partial ?? partial) && <p role="status">Some events could not load. Refresh to try again.</p>}
        <div className={styles.filters}>
          <label className={styles.search}>
            <span className={home.srOnly}>Search events</span>
            <MagnifyingGlassIcon size={17} aria-hidden="true"/>
            <input type="search" placeholder="Search events" value={query} maxLength={140} onChange={event => { setQuery(event.target.value); setPage(1); }}/>
          </label>
          <div className={styles.filterControl}>
            <EsportsSelect label="Event status" value={status} onValueChange={value => { setStatus(value as typeof status); setPage(1); }}
              options={[{ value: "all", label: "All statuses" }, ...phases.map(phase => ({ value: phase.id, label: phase.title }))]}/>
          </div>
          <span className={styles.resultCount} role="status">{result ? `${result.total} ${result.total === 1 ? "event" : "events"}` : current?.error ? "Unavailable" : "Loading events…"}</span>
        </div>
        {visible.length ? <div className={home.eventSections}>
          {phases.map(phase => {
            const events = visible.filter(event => event.status === phase.id);
            return events.length > 0 && <section key={phase.id} className={home.eventSection} data-status={phase.id} aria-labelledby={`studio-events-${phase.id}`}>
              <header className={home.sectionHeader}><h3 id={`studio-events-${phase.id}`}>{phase.title}</h3></header>
              <ul className={`${home.eventGrid} ${styles.eventGrid}`}>
                {events.map(event => {
                  const date = [formatDate(event.startsOn), event.startsOn !== event.endsOn && formatDate(event.endsOn)].filter(Boolean).join(" – ");
                  const updated = formatDate(event.updatedAt);
                  return <li key={event.id} className={home.eventCard} data-status={phase.id}>
                    <button type="button" className={`${home.eventCardAction} ${styles.eventAction}`} disabled={busy} onClick={() => onOpen(event)}>
                      {event.image ? <FrontPageImage {...event.image} sizes="(max-width: 560px) 93vw, (max-width: 880px) 46vw, 31vw"/>
                        : <span className={home.eventWithoutImage} aria-hidden="true">{event.name}</span>}
                      <span className={home.eventTicket}>
                        <span className={home.eventStatus}>{event.version}</span>
                        <span className={home.gameTag}>{gameLabels.get(event.game)}</span>
                      </span>
                      <span className={home.eventCopy}>
                        <strong className={home.eventTitle}>{event.name}</strong>
                        {date && <span className={home.date}><CalendarBlankIcon size={14} aria-hidden="true"/>{date}</span>}
                        {updated && <time className={`${home.date} ${styles.lastSaved}`} dateTime={event.updatedAt}>Saved {updated}</time>}
                        <ArrowUpRightIcon className={home.cardArrow} size={17} aria-hidden="true"/>
                      </span>
                    </button>
                  </li>;
                })}
              </ul>
            </section>;
          })}
        </div> : current?.error ? <div className={home.empty}><p role="alert">{current.error}</p>
          <StudioEditorButton onClick={() => setResponse(null)}>Retry</StudioEditorButton></div> : result && <div className={home.empty}>
          <p>{result.available ? "No matching events." : "No events in this workspace."}</p>
          {result.available > 0 && <button type="button" onClick={() => { setQuery(""); setStatus("all"); setPage(1); }}>Clear filters</button>}
        </div>}
        {!result && !current?.error && <EsportsContentSkeleton label="Loading event cards" variant="cards"/>}
        {pageCount > 1 && <nav className={home.pagination} aria-label="Event pages">
          <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous page</button>
          <span aria-live="polite">Page {currentPage} of {pageCount}</span>
          <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next page</button>
        </nav>}
      </section>
    </div>
  </div>;
}
