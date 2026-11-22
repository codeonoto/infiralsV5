import type { Competition } from "./competition";
import { normalizeEventTab } from "./section-navigation";

/**
 * Strip tab-irrelevant arrays before passing a competition into the client view.
 * Prevents multi-megabyte per-player/per-match RSC payloads on the default overview tab.
 */
export function projectCompetitionForTab(event: Competition, rawTab?: string): Competition {
  const tab = normalizeEventTab(rawTab);
  const recordedScorecardCount =
    event.recordedScorecardCount ?? (event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0));

  const base: Competition = {
    ...event,
    recordedScorecardCount,
    evidence: [],
  };

  if (tab === "overview") {
    return {
      ...base,
      series: event.series.slice(-8),
      brMatches: [],
      fixtures: [],
      statistics: [],
      matchStandings: [],
      teamStatistics: [],
      awards: [],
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
    return {
      ...base,
      brMatches: event.brMatches.map(match => ({ ...match, results: [] })),
      fixtures: [],
      matchStandings: [],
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
      standings: [],
      awards: [],
    };
  }

  // teams | format | prizes | awards | news
  return {
    ...base,
    series: [],
    brMatches: [],
    fixtures: [],
    statistics: [],
    matchStandings: [],
    teamStatistics: [],
    standings: [],
    awards: tab === "awards" ? event.awards : [],
  };
}
