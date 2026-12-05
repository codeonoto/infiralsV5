"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRightIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { esportsGames, type GameId } from "@/lib/esports/types";
import { esportsIsoDay, formatEsportsDate, formatEsportsTime } from "@/lib/esports/date-time";
import { esportsCalendarFile, type EsportsCalendarEntry } from "@/lib/esports/match-calendar";
import { esportsGame, esportsHref } from "@/lib/esports/section-navigation";
import { EsportsEditorialLink } from "./esports-editorial-link";
import { EsportsFrameDivider, EsportsSectionFrame } from "./esports-section-frame";
import { EsportsSectionSearch } from "./esports-section-search";
import { EsportsSelect } from "./esports-select";
import { useEsportsPreference } from "./use-esports-preference";
import { CompetitionReportDialog } from "./competition-report-dialog";
import frame from "./esports-section-frame.module.css";
import { EsportsEmptyState } from "./esports-empty-state";
import s from "./esports-match-calendar.module.css";

function download(entry: EsportsCalendarEntry, reminder: boolean) {
  const url = URL.createObjectURL(new Blob([esportsCalendarFile(entry, location.origin, Date.now(), reminder)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${entry.id.replace(/[^a-z0-9-]/gi, "-")}.ics`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function EsportsMatchCalendar({ entries, game, asOf }: { entries: EsportsCalendarEntry[]; game?: GameId; asOf: number }) {
  const router = useRouter();
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [localTime, setLocalTime] = useState(false);
  const [limit, setLimit] = useState(30);
  const [saved] = useEsportsPreference("saved-events");
  const [savedOnly, setSavedOnly] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [selectedMatch,setSelectedMatch] = useState<EsportsCalendarEntry>();
  const query = search.trim().toLowerCase();
  const filtered = entries.filter(row => (!kind || kind === row.kind) &&
    (!savedOnly || saved.split("|").includes(row.id.split(":")[0])) &&
    `${row.event} ${row.label} ${row.stage ?? ""}`.toLowerCase().includes(query));
  const zone = localTime ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;
  const today = esportsIsoDay(asOf,zone);
  const groups = new Map<string,EsportsCalendarEntry[]>();
  const displayDay = (row: EsportsCalendarEntry) => row.kind === "match" ? esportsIsoDay(row.start,zone) :
    row.status === "ongoing" && row.start < today ? today : row.start;
  for (const row of filtered.slice(0,limit)) {
    const day = displayDay(row);
    groups.set(day,[...(groups.get(day) ?? []),row]);
  }
  function localMatchTime(start: string) {
    return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(start));
  }
  function entryLabel(row: EsportsCalendarEntry) {
    return <><strong>{row.label}</strong>
      <small>{[!game && esportsGames.find(item => item.id === row.game)?.label,
        row.kind === "match" ? row.event : row.status === "ongoing" ? "Ongoing event" : "Upcoming event", row.stage].filter(Boolean).join(" · ")}</small>
      <ArrowUpRightIcon size={16} aria-hidden="true"/></>;
  }
  return <EsportsSectionFrame title="Match Calendar"
    action={game && <EsportsEditorialLink href="/esports/calendar">All-games calendar</EsportsEditorialLink>}>
    <div className={`${frame.controls} ${s.calendarFilters}`} role="group" aria-label="Calendar filters">
      {!game && <EsportsSelect label="Game calendar" value="" options={[{ value: "", label: "All games" },
        ...esportsGames.map(item => ({ value: item.id, label: item.label }))]} onValueChange={value => {
          const selected = esportsGame(value);
          if (selected) router.push(esportsHref(selected, "calendar"));
        }}/>}
      <EsportsSelect label="Schedule" value={kind} options={[{ value: "", label: "All dates" }, { value: "match", label: "Matches" },
        { value: "event", label: "Event dates" }]} onValueChange={value => { setKind(value); setLimit(30); }}/>
      <EsportsSectionSearch label="Search schedule" placeholder="Event, stage or team"
        value={search} onValueChange={value => { setSearch(value); setLimit(30); }}/>
      <button type="button" aria-pressed={localTime} className={s.action} onClick={() => setLocalTime(value => !value)}>{localTime ? "Local time" : "India time"}</button>
      <button type="button" aria-pressed={savedOnly} className={s.action} onClick={() => setSavedOnly(value => !value)}>Saved events</button>
      <label className={s.reminder}><input type="checkbox" checked={reminder} onChange={e => setReminder(e.target.checked)}/> 30-minute download reminder</label>
    </div>
    <EsportsFrameDivider />
    {filtered.length ? <div className={s.days} aria-live="polite">
      {[...groups.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([day, rows]) => <section className={s.day} key={day}>
        <h2>{day === today ? "Today · " : ""}<time dateTime={day}>{formatEsportsDate(day)}</time></h2>
        <ul>{rows.map(row => <li key={row.id} className={s.entry}>
          <time dateTime={row.start}>{row.kind === "match" ? (localTime ? localMatchTime(row.start) : formatEsportsTime(row.start)) :
            row.end && row.end !== row.start ? `Through ${formatEsportsDate(row.end)}` : "Event date"}</time>
          {row.report ? <button type="button" className={s.entryReport} aria-haspopup="dialog" onClick={() => setSelectedMatch(row)}>{entryLabel(row)}</button>
            : <Link href={row.href} prefetch={false}>{entryLabel(row)}</Link>}
          <button type="button" className={s.action} onClick={() => download(row,reminder)} aria-label={`Add ${row.label} to calendar`}>
            <DownloadSimpleIcon size={16} aria-hidden="true"/>Add to calendar
          </button>
        </li>)}</ul>
      </section>)}
    </div> : <EsportsEmptyState announce title={entries.length ? "No matching dates" : "No upcoming dates"}
      description={entries.length ? "Try another game or date range." : undefined}/>}
    {filtered.length > limit && <div className={s.more}><button type="button" className={s.action} onClick={() => setLimit(value => value + 30)}>Show more dates</button></div>}
    {selectedMatch?.report && <CompetitionReportDialog scope={{id:selectedMatch.report.eventId,game:selectedMatch.game,name:selectedMatch.event}}
      initial={{entity:{kind:"match",id:selectedMatch.report.matchId,label:selectedMatch.label,stageId:selectedMatch.report.stageId}}}
      matchesPath={selectedMatch.href} onClose={() => setSelectedMatch(undefined)}/>}
  </EsportsSectionFrame>;
}
