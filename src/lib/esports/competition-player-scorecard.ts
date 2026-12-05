import type { Competition } from "./competition";
import { competitionPlayerStatistics } from "./competition-overview";
import { battleRoyalePlayerMetrics } from "./competition-stat-filters";

type PlayerStatistic = NonNullable<Competition["statistics"]>[number];
type Match = Competition["brMatches"][number];

export const scorecardPlayerMetrics = battleRoyalePlayerMetrics.filter(key => key !== "matches");
export type ScorecardPlayerMetric = typeof scorecardPlayerMetrics[number];
export type ScorecardPlayerEdits = Map<string, {
  teamId: string;
  playerId: string;
  metrics: Partial<Record<ScorecardPlayerMetric, string>>;
}>;

export function scorecardPlayerKey(teamId: string, playerId: string) {
  return JSON.stringify([teamId, playerId]);
}

export function scorecardPlayerRows(event: Competition, match: Match) {
  const statistics = event.statistics?.filter(row => row.matchId === match.id && row.stageId === match.stageId);
  return new Map(competitionPlayerStatistics({ ...event, statistics }).map(row => [
    scorecardPlayerKey(row.teamId, row.playerId), row,
  ]));
}

export function scorecardPlayerValue(value: string) {
  const input = value.trim();
  if (!input) return null;
  return /^\d+$/.test(input) && Number.isSafeInteger(Number(input)) ? Number(input) : Number.NaN;
}

export function applyScorecardPlayerEdits(event: Competition, match: Match, edits: ScorecardPlayerEdits) {
  const original = event.statistics ?? [];
  const existing = scorecardPlayerRows(event, match);
  const participating = new Set(match.results.map(row => row.teamId));
  const changes = new Map<string, PlayerStatistic>();
  for (const edit of edits.values()) {
    if (!participating.has(edit.teamId) || !event.teams.some(team => team.id === edit.teamId &&
      team.roster.some(player => player.id === edit.playerId && !player.isStaff))) {
      throw Error("Choose a rostered player from a team in this match.");
    }
    const key = scorecardPlayerKey(edit.teamId, edit.playerId);
    const row = existing.get(key);
    const metrics = { ...row?.metrics };
    const editedMetrics = new Set(row?.editedMetrics);
    let changed = false;
    for (const field of scorecardPlayerMetrics) {
      const input = edit.metrics[field];
      if (input === undefined) continue;
      const value = scorecardPlayerValue(input);
      if (Number.isNaN(value)) throw Error("Enter player stats as whole numbers of zero or more.");
      if (value === (metrics[field] ?? null)) continue;
      metrics[field] = value;
      if (field === "eliminations") delete metrics.kills;
      editedMetrics.add(field);
      changed = true;
    }
    if (!changed) continue;
    changes.set(key, {
      id: row?.id ?? crypto.randomUUID(),
      teamId: edit.teamId, playerId: edit.playerId, stageId: match.stageId, matchId: match.id,
      sourceUrl: row?.sourceUrl ?? match.sourceUrl,
      metrics: { ...metrics, matches: 1 },
      editedMetrics: [...editedMetrics],
    });
  }
  if (!changes.size) return event.statistics;
  const pending = new Map(changes);
  const statistics = original.flatMap(row => {
    if (row.matchId !== match.id || row.stageId !== match.stageId) return [row];
    const key = scorecardPlayerKey(row.teamId, row.playerId);
    if (!changes.has(key)) return [row];
    const replacement = pending.get(key);
    pending.delete(key);
    return replacement ? [replacement] : [];
  });
  return [...statistics, ...pending.values()];
}
