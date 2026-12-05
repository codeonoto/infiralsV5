import type { Competition } from "./competition";
import { competitionPublicAwards } from "./competition-roster";
import { competitionSwissStage } from "./competition-swiss";
import { competitionTopEliminators } from "./competition-overview";
import type { CompletedEsportsEvent, ScheduledEsportsEvent } from "./types";

/** Shared public section order for every game and both event editors. */
export const eventSections = [
  ["overview", "Overview"],
  ["awards", "MVPs & awards"],
  ["matches", "Matches & streams"],
  ["teams", "Teams & rosters"],
  ["prizes", "Prize pool"],
  ["statistics", "Statistics"],
  ["progression", "Road to final"],
  ["news", "News"],
] as const;

export type EventSection = typeof eventSections[number][0];

export function eventSection(value?: string): EventSection {
  // Keep links to retired event tabs usable.
  if (value === "schedule" || value === "results") return "matches";
  return eventSections.find(([id]) => id === value)?.[0] ?? "overview";
}

export function visibleEventSections(mode: "upcoming" | "ongoing" | "completed") {
  return mode === "upcoming" ? eventSections.filter(([id]) => ["overview", "teams", "news"].includes(id)) : eventSections;
}

export function competitionSections(event: Competition, hasNews: boolean, hidden: EventSection[] = []): EventSection[] {
  const available = {
    overview: true,
    awards: competitionPublicAwards(event).length > 0 || Boolean(event.prizeBreakdown?.awardCategories?.length) || competitionTopEliminators(event).length > 0,
    matches: (event.recordedScorecardCount ?? event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0)) > 0 ||
      Boolean(event.broadcasts?.some(row => row.kind !== "trailer") || event.fixtures?.length),
    teams: event.teams.length > 0,
    prizes: Boolean(event.prizePool || event.prizeBreakdown?.team || event.prizeBreakdown?.individual || event.prizeBreakdown?.payouts?.length || event.prizeBreakdown?.awardCategories?.length),
    statistics: Boolean(event.statistics?.length || event.teamStatistics?.length),
    progression: (event.status === "completed" && event.stages.length > 0) ||
      event.series.some(series => series.destinations?.length || series.nextSeriesId) ||
      event.stages.some(stage => stage.advancement?.length || competitionSwissStage(stage)),
    news: hasNews,
  };
  return eventSections.filter(([tab]) => available[tab] && !hidden.includes(tab)).map(([tab]) => tab);
}

export function scheduledEventSections(event: ScheduledEsportsEvent, record?: CompletedEsportsEvent): EventSection[] {
  if (record && event.status === "Ongoing") return eventSections.map(([tab]) => tab);
  const available: EventSection[] = ["overview", "teams"];
  if (record?.prizePoolInr || event.prizeAmount || (event.prizePool && !/confirmed|pending|^tbd$|^—$/i.test(event.prizePool))) available.push("prizes");
  if (record?.news?.length) available.push("news");
  return available;
}
