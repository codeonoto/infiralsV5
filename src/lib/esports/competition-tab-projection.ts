import type { Competition } from "./competition";
import { normalizeEventTab } from "./section-navigation";
import { competitionTopEliminators } from "./competition-overview";
import { competitionStageBoards } from "./competition-standings";
import { competitionPublicDocument } from "./competition-public-document";
import { competitionPublicAwards } from "./competition-roster";

/**
 * Strip tab-irrelevant arrays before passing a competition into the client view.
 * Prevents multi-megabyte per-player/per-match RSC payloads on the default overview tab.
 */
export function projectCompetitionForTab(event: Competition, rawTab?: string): Competition {
  const tab = normalizeEventTab(rawTab);
  const recordedScorecardCount =
    event.recordedScorecardCount ?? (event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0));
  const publicEvent = competitionPublicDocument(event);

  const base: Competition = {
    ...publicEvent,
    recordedScorecardCount,
    evidence: [],
    podium: tab === "overview" ? publicEvent.podium : undefined,
  };

  if (tab === "overview") {
    return {
      ...base,
      series: event.series.slice(-8),
      brMatches: [],
      fixtures: [],
      standings: event.stages.flatMap(stage => competitionStageBoards(event, stage.id)),
      statistics: [],
      matchStandings: [],
      teamStatistics: [],
      awards: event.status === "completed" ? publicEvent.awards : [],
    };
  }

  if (tab === "matches") {
    return {
      ...base,
      statistics: [],
      teamStatistics: [],
      awards: [],
    };
  }

  if (tab === "statistics") {
    const boardIds = new Set(event.matchStandings?.map(board => board.id));
    for (const row of event.statistics ?? []) if (row.matchId) boardIds.add(row.matchId);
    return {
      ...base,
      brMatches: event.brMatches.map(match => ({ ...match, results: [] })),
      fixtures: event.fixtures?.filter(fixture => boardIds.has(fixture.id)),
      matchStandings: event.matchStandings?.map(board => ({ ...board, rows: [] })),
      standings: [],
      awards: [],
    };
  }

  if (tab === "progression") {
    return {
      ...base,
      brMatches: [],
      fixtures: [],
      statistics: [],
      matchStandings: [],
      teamStatistics: [],
      standings: event.stages.flatMap(stage => competitionStageBoards(event, stage.id)),
      awards: [],
    };
  }

  // teams | prizes | awards | news
  return {
    ...base,
    series: [],
    brMatches: [],
    fixtures: [],
    statistics: tab === "awards" ? competitionTopEliminators(event) : [],
    matchStandings: [],
    teamStatistics: [],
    standings: [],
    awards: tab === "awards" ? competitionPublicAwards(event) : [],
  };
}
