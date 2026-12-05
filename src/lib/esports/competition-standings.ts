import type { Competition, CompetitionStage, CompetitionStanding } from "./competition";
import { applyCompetitionScoring } from "./competition-scoring.mjs";
import { esportsIsoDay } from "./date-time";

type Match = Competition["brMatches"][number];

export function competitionNamedGroups(stage?: CompetitionStage) {
  const groups = stage?.groups ?? [];
  return groups.length > 1 || stage?.scoring?.byGroup ? groups : [];
}

function participants(ids: string[]) {
  return [...ids].sort().join("\u001f");
}

/** Totals from recorded points. Preserve ties when the source supplies no tie-break. */
export function scorecardStandings(event: Competition, stageId: string): CompetitionStanding[] {
  const stage = event.stages.find(stage => stage.id === stageId);
  const matches = event.brMatches.filter(match => match.stageId === stageId);
  if (!stage || !matches.length || matches.some(match => match.results.some(row => row.points == null || !Number.isFinite(row.points)))) return [];

  const lobbies = new Map<string, Match[]>();
  const appearances = new Map<string, number>();
  for (const match of matches) {
    const lobby = participants(match.results.map(row => row.teamId));
    const cohort = lobbies.get(lobby);
    if (cohort) cohort.push(match);
    else lobbies.set(lobby, [match]);
    for (const row of match.results) appearances.set(row.teamId, (appearances.get(row.teamId) ?? 0) + 1);
  }

  const configuredGroups = new Map(stage.groups?.map(group => [participants(group.teamIds), group.name]));
  const explicitGroups = configuredGroups.size > 1 && [...lobbies.keys()].every(lobby => configuredGroups.has(lobby));
  // Rotating lobbies can share a table when every participant played the same number of matches.
  // Count each fixed group separately, even when all groups have the same number of games.
  const fixedGroups = [...lobbies.values()].reduce((count, games) => count + games[0].results.length, 0) === appearances.size;
  const perLobby = lobbies.size > 1 && (explicitGroups || fixedGroups || new Set(appearances.values()).size > 1);
  const scopes = perLobby
    ? [...lobbies].map(([key, matches], index) => ({ matches, lobby: configuredGroups.get(key) ?? `Lobby ${index + 1}` }))
    : [{ matches, lobby: undefined }];

  return scopes.map(({ matches, lobby }) => {
    const totals = new Map<string, { teamId: string; played: number; points: number; wins: number; eliminations: number }>();
    for (const match of matches) for (const row of match.results) {
      const total = totals.get(row.teamId) ?? { teamId: row.teamId, played: 0, points: 0, wins: 0, eliminations: 0 };
      total.played++;
      total.points += row.points!;
      total.wins += Number(row.placement === 1);
      total.eliminations += row.eliminations;
      totals.set(row.teamId, total);
    }
    const ordered = [...totals.values()].sort((a, b) => b.points - a.points || a.teamId.localeCompare(b.teamId));
    let rank = 0;
    return {
      stageId, lobby, throughMatch: matches.length, sourceUrl: matches[0].sourceUrl, scorecardsOnly: true,
      rows: ordered.map((row, index) => {
        if (!index || row.points !== ordered[index - 1].points) rank = index + 1;
        return { ...row, rank };
      }),
    };
  });
}

export function competitionStageBoards(event: Competition, stageId: string): CompetitionStanding[] {
  const calculated = event.standings.filter(board => board.stageId === stageId && board.computed && !board.recordedOn);
  if (calculated.length) return calculated;
  const saved = event.standings.findLast(board => board.stageId === stageId && !board.scorecardsOnly && !board.recordedOn)
    ?? event.standings.findLast(board => board.stageId === stageId && !board.scorecardsOnly);
  if (saved) return [saved];
  const projected = event.standings.filter(board => board.stageId === stageId && board.scorecardsOnly);
  return projected.length ? projected : scorecardStandings(event, stageId);
}

export function competitionMatchDate(match: Pick<Competition["brMatches"][number], "playedOn" | "startsAt">) {
  return match.playedOn ?? (match.startsAt ? esportsIsoDay(match.startsAt) : "");
}

/** A cumulative view requires dated scorecards for the entire stage. */
export function competitionDayBoards(event: Competition, stageId: string, date: string): CompetitionStanding[] {
  const saved = event.standings.filter(board => board.stageId === stageId && board.recordedOn === date);
  if (saved.length) return saved;
  const stageMatches = event.brMatches.filter(match => match.stageId === stageId);
  if (stageMatches.some(match => !competitionMatchDate(match))) return [];
  const day = stageMatches.find(match => competitionMatchDate(match) === date);
  if (!day) return [];
  const result = { ...event, standings: [], brMatches: stageMatches.filter(match => competitionMatchDate(match) <= date) };
  const computed = applyCompetitionScoring(result).standings;
  return (computed.length ? computed : scorecardStandings(result, stageId)).map(board =>
    ({ ...board, recordedOn: date, dayNumber: day.dayNumber }));
}
