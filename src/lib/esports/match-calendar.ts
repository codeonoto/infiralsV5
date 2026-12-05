import type { PublishedCompetition } from "./competition";
import { competitionEventHref, competitionListingCategory } from "./competition-listing";
import { esportsIsoDay } from "./date-time";
import type { GameId, ScheduledEsportsEvent } from "./types";
import { esportsHref } from "./section-navigation";

export type EsportsCalendarEntry = {
  id: string; game: GameId; event: string; label: string; stage?: string;
  start: string; end?: string; href: string; venue?: string | null; kind: "match" | "event";
  status: "ongoing" | "upcoming";
  report?: { eventId: string; matchId: string; stageId: string };
};

export function esportsMatchCalendar(records: PublishedCompetition[], scheduled: ScheduledEsportsEvent[], now: number): EsportsCalendarEntry[] {
  const today = esportsIsoDay(now);
  const covered = new Set(records.map(record => record.id));
  const rows = records.flatMap<EsportsCalendarEntry>(record => {
    const event = record.published, status = competitionListingCategory(record);
    if (status === "past" || event.supersededBy) return [];
    const base = { game: event.game, event: event.name, venue: event.venue, status };
    const href = competitionEventHref(record);
    const played = new Set([...(event.brMatches ?? []), ...(event.matchStandings ?? [])].map(row => row.id));
    const teams = new Map(event.teams?.map(team => [team.id, team.name]));
    const stages = new Map(event.stages?.map(stage => [stage.id, stage.name]));
    const fixtures = (event.fixtures ?? []).filter(row => !row.cancelled);
    const series = event.series ?? [];
    const seriesIds = new Set(series.map(row => row.id));
    const matches = [
      ...fixtures.filter(row => !played.has(row.id) && !seriesIds.has(row.id)).map(row => ({ ...row, label: row.match ? `Match ${row.match.number} · ${row.match.map}` : row.label })),
      ...series.filter(row => row.status === "scheduled" || row.status === "live").map(row =>
        ({ ...row, label: row.teamIds.map(id => id ? teams.get(id) ?? "TBD" : "TBD").join(" vs ") })),
    ];
    const future = matches.flatMap(row => row.startsAt && Date.parse(row.startsAt) >= now ? [{
      ...base, id: `${event.id}:${row.id}`, label: row.label, stage: stages.get(row.stageId), start: row.startsAt,
      href: `${href}?${new URLSearchParams({ tab: "matches", stage: row.stageId, match: row.id })}#match-schedule`, kind: "match" as const,
      report: { eventId:event.id,matchId:row.id,stageId:row.stageId },
    }] : []);
    if (future.length) return future;
    if (!event.startsOn || (event.endsOn ?? event.startsOn) < today) return [];
    return [{ ...base, id: event.id, label: event.name, start: event.startsOn, end: event.endsOn ?? undefined, href, kind: "event" }];
  });
  for (const event of scheduled) {
    if (covered.has(event.id)) continue;
    const iso = event.startsOn ?? event.dates.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
    if (!iso || !Number.isFinite(Date.parse(iso)) || (event.endsOn ?? iso) < today) continue;
    rows.push({ id: event.id, game: event.game, event: event.name, label: event.name, venue: event.venue, start: iso, end:event.endsOn, kind: "event",
      status: event.status === "Ongoing" ? "ongoing" : "upcoming", href: esportsHref(event.game, `${event.status === "Ongoing" ? "ongoing" : "events"}/${event.id}`) });
  }
  return rows.sort((left, right) => Date.parse(left.start) - Date.parse(right.start) || left.id.localeCompare(right.id));
}

const escapeText = (value: string) => value.replaceAll("\\", "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const compactDate = (value: string) => value.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
export function esportsCalendarFile(entry: EsportsCalendarEntry, origin: string, now: number, reminder = false) {
  const allDay = entry.kind === "event";
  const start = allDay ? entry.start : new Date(entry.start).toISOString();
  const endDay = entry.end ?? entry.start;
  const end = allDay ? new Date(Date.parse(endDay) + 86400000).toISOString().slice(0, 10) : undefined;
  const dateProperty = allDay ? ";VALUE=DATE" : "";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//INFIRALS//Esports Calendar//EN", "BEGIN:VEVENT",
    `UID:${escapeText(entry.id)}@infirals.in`, `DTSTAMP:${compactDate(new Date(now).toISOString())}`,
    `DTSTART${dateProperty}:${compactDate(start)}`, ...(end ? [`DTEND${dateProperty}:${compactDate(end)}`] : []),
    `SUMMARY:${escapeText(entry.kind === "match" ? `${entry.event} · ${entry.label}` : entry.event)}`,
    ...(entry.venue ? [`LOCATION:${escapeText(entry.venue)}`] : []),
    `URL:${new URL(entry.href, origin).href}`,
    ...(reminder && !allDay ? ["BEGIN:VALARM","TRIGGER:-PT30M","ACTION:DISPLAY",`DESCRIPTION:${escapeText(entry.label)}`,"END:VALARM"] : []),
    "END:VEVENT", "END:VCALENDAR",
  ];
  const encoder = new TextEncoder();
  return lines.map(line => {
    let folded = "", length = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (length + bytes > 75) { folded += "\r\n "; length = 1; }
      folded += char;
      length += bytes;
    }
    return folded;
  }).join("\r\n") + "\r\n";
}
