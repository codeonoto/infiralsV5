import type { Competition } from "./competition";
import { competitionMatchDate } from "./competition-standings";

export type StatMatch = { stageId: string; label: string; map?: string; date?: string };

export function competitionStatMatches(event: Competition) {
  const matches = new Map<string, StatMatch>();
  for (const match of event.brMatches) {
    matches.set(match.id, { stageId:match.stageId, map: match.map, date: competitionMatchDate(match) || undefined,
      label: [match.number && "Match " + match.number, match.map].filter(Boolean).join(" · ") });
  }
  const fixtures = new Map(event.fixtures?.map(fixture => [fixture.id, fixture]));
  for (const board of event.matchStandings ?? []) {
    if (matches.has(board.id)) continue;
    const fixture = fixtures.get(board.id);
    matches.set(board.id, { stageId:board.stageId, map:board.map, date:fixture && (competitionMatchDate(fixture) || undefined),
      label:fixture?.match ? `Match ${fixture.match.number} · ${board.map}` : board.map });
  }
  const teams = new Map(event.teams.map(team => [team.id, team.name]));
  for (const series of event.series) {
    matches.set(series.id, {
      stageId:series.stageId,
      label: series.teamIds.map(id => id && teams.get(id) || "TBD").join(" vs "),
      date: competitionMatchDate(series) || undefined,
    });
  }
  for (const fixture of event.fixtures ?? []) {
    if (fixture.cancelled || matches.has(fixture.id)) continue;
    matches.set(fixture.id, { stageId: fixture.stageId, label: fixture.label, map: fixture.match?.map,
      date: competitionMatchDate(fixture) || undefined });
  }
  return matches;
}

type Row = { name: string; metrics: Record<string, number | null | undefined> };

const metricLabels: Record<string, string> = {
  mostEliminations: "Most eliminations", zeroEliminationMatches: "Zero-elimination matches",
  fivePlusEliminationMatches: "5+ elimination matches", survivalSeconds: "Survival (s)",
  averageSurvivalSeconds: "Avg. survival (s)", adr: "ADR", acs: "ACS",
};

export const battleRoyalePlayerMetrics = ["eliminations", "damage", "knocks", "assists", "survivalSeconds", "matches"] as const;

export function competitionPlayerMetricColumns(format: Competition["format"], available: readonly string[],
  saved: readonly string[] = [], includeMissing = false) {
  const standard = format === "battle-royale" ? battleRoyalePlayerMetrics : [];
  return [...new Set([...standard, ...saved, ...available])].filter(key =>
    available.includes(key) || includeMissing && standard.some(metric => metric === key));
}

export function competitionMetricLabel(key: string) {
  return metricLabels[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, char => char.toUpperCase());
}

export function statMetricOptions(rows: readonly Pick<Row, "metrics">[]) {
  const metrics = new Set<string>();
  for (const row of rows) for (const [key, value] of Object.entries(row.metrics)) {
    if (typeof value === "number" && Number.isFinite(value)) metrics.add(key);
  }
  return [...metrics];
}

export function sortStatRows<T extends Row>(rows: T[], metric: string, order: "asc" | "desc") {
  if (!metric) return rows;
  return rows.toSorted((a, b) => {
    const left = a.metrics[metric], right = b.metrics[metric];
    if (left == null || right == null) return Number(left == null) - Number(right == null);
    return (order === "desc" ? right - left : left - right) || a.name.localeCompare(b.name);
  });
}
