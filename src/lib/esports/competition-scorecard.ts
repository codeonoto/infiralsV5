import type { Competition } from "./competition";
import { competitionMatchDate, competitionNamedGroups } from "./competition-standings";
import { competitionScoringGroup } from "./competition-scoring.mjs";
import { esportsIsoDay } from "./date-time";
import { competitionBattleRoyaleResults, type FeedResult } from "./competition-live-view";
import { broadcastWatchUrl } from "./broadcast-embed";

export type CompetitionScorecard = {
  id: string;
  stageId: string;
  map: string;
  number?: number;
  date: string | null;
  dayNumber?: number;
  group?: string;
  order: "placement" | "score";
  rows: { teamId: string; rank: number; finishPoints: number; total: number | null }[];
  replay?: { url: string; match: boolean };
};

export function competitionScorecard(event: Competition, id: string): CompetitionScorecard | undefined {
  const scored = event.brMatches.find(match => match.id === id);
  const points = event.matchStandings?.find(match => match.id === id);
  const record = scored ?? points;
  if (!record) return;

  const stage = event.stages.find(stage => stage.id === record.stageId);
  const fixture = event.fixtures?.find(fixture => fixture.id === id && !fixture.cancelled);
  const date = (scored && competitionMatchDate(scored)) || (fixture?.startsAt && esportsIsoDay(fixture.startsAt)) ||
    stage?.schedule?.days?.find(day => day.day === scored?.dayNumber)?.date || null;
  const replays = event.broadcasts?.filter(row => row.kind === "recording" && (!row.stageId || row.stageId === record.stageId)) ?? [];
  const exact = replays.find(row => row.matchId === id);
  const dayReplay = replays.find(row => date && !row.matchId && (row.airedOn ?? (row.startsAt && esportsIsoDay(row.startsAt))) === date);
  const video = exact ?? dayReplay;
  const multiplier = stage?.scoring?.eliminationPoints ?? 1;
  const rows = scored
    ? scored.results.map(row => ({ teamId: row.teamId, rank: row.placement, finishPoints: row.eliminations * multiplier, total: row.points }))
    : (points?.rows ?? []).map(row => ({ teamId: row.teamId, rank: row.scoreboardRank, finishPoints: row.eliminations, total: row.points }));
  const participants = fixture?.match?.teamIds ?? rows.map(row => row.teamId);
  const group = participants.length > 1 ? competitionScoringGroup(competitionNamedGroups(stage),participants)?.name : undefined;
  const dayNumber = scored?.dayNumber ?? stage?.schedule?.days?.find(day => day.date === date)?.day;
  return {
    id, stageId: record.stageId, map: record.map, number:scored?.number ?? fixture?.match?.number, date, order: scored ? "placement" : "score",
    dayNumber, group,
    rows: rows.sort((left, right) => left.rank - right.rank),
    ...(video && { replay: { url: broadcastWatchUrl(video.url, video.startSeconds), match: Boolean(exact) } }),
  };
}

export function competitionScorecardHref(matchesPath: string, matchId: string, stageId?: string, date?: string | null) {
  const [path, query] = matchesPath.split("#",1)[0].split("?",2);
  const params = new URLSearchParams(query);
  if (stageId) {
    params.set("stage",stageId);
    if (date) params.set("day",date);
    else params.delete("day");
  }
  params.set("match",matchId);
  return `${path}?${params}#match-scorecard`;
}

export type CompetitionTeamMatch = {
  match: FeedResult;
  map: string;
  number?: number;
  date: string | null;
  rank: number;
  order: CompetitionScorecard["order"];
  finishPoints: number;
  total: number | null;
};

export function competitionTeamMatches(event: Competition, stageId: string, teamId: string): CompetitionTeamMatch[] | undefined {
  if (event.format !== "battle-royale" || !event.stages.some(stage => stage.id === stageId) ||
    !event.teams.some(team => team.id === teamId)) return;

  const results = competitionBattleRoyaleResults(event).filter(match => match.stageId === stageId).reverse()
    .sort((left, right) => (right.date ?? "").localeCompare(left.date ?? ""));
  return results.flatMap(match => {
    const card = competitionScorecard(event, match.id);
    const row = card?.rows.find(row => row.teamId === teamId);
    if (!card || !row || card.stageId !== stageId) return [];
    return [{ match, map:card.map, number:card.number, date:card.date,
      rank: row.rank, order: card.order, finishPoints: row.finishPoints, total: row.total }];
  });
}
