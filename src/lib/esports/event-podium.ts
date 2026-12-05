import {posterStandings} from "./standings-poster";
import type {CompletedEsportsEvent} from "./types";
import type { Competition, CompetitionStanding, EventCardFinish } from "./competition";

export function eventSmashResult(event: CompletedEsportsEvent) {
  const rule = event.checkpoint.smashRule;
  return rule?.enabled && rule.championTeamId ? rule : event.archive?.stages?.at(-1)?.smash ?? (rule?.enabled ? rule : undefined);
}

/** A confirmed Smash champion wins even when another team has more points. */
export function eventPodiumRows(event:CompletedEsportsEvent){
  const smash = eventSmashResult(event);
  return posterStandings(event.checkpoint.teams,event.status?"ongoing":"completed",smash?{
    threshold:smash.threshold??undefined,
    championTeamId:event.status?undefined:smash.championTeamId,
    decidedAfterMatch:smash.decidedAfterMatch,
  }:undefined);
}

function finalStageId(event: Competition) {
  return event.lifecycle?.stageId ?? event.stages?.at(-1)?.id ?? event.standings?.at(-1)?.stageId;
}

export function competitionStandingsFinishes(event: Competition, board?: CompetitionStanding): EventCardFinish[] {
  if (!board || board.scorecardsOnly || board.lobby || board.stageId !== finalStageId(event)) return [];
  return competitionCardPodium(event);
}

function competitionSmashWinner(event: Competition) {
  return event.smashChampionTeamId ?? event.awards?.find(award => /^smash winner$/i.test(award.title.trim()))?.recipientTeamId;
}

export function archivedSmashEventId(event: Competition) {
  return (event.lifecycle?.phase ?? event.status) === "completed" && !competitionSmashWinner(event) ? event.legacyId : undefined;
}

export function withArchivedSmashFinish(event: Competition, previous?: CompletedEsportsEvent | null): Competition {
  const legacyId = archivedSmashEventId(event);
  if (!legacyId || !previous || previous.id !== legacyId || previous.game !== event.game || previous.status) return event;
  const champion = eventSmashResult(previous)?.championTeamId;
  if (!champion || !event.teams?.some(team => team.id === champion)) return event;
  const podium = previous.podium?.find(row => row.rank === 1)?.teamId === champion ? previous.podium : undefined;
  return {...event,smashChampionTeamId:champion,podium:event.podium?.length ? event.podium : podium};
}

export function competitionCardPodium(event: Competition): EventCardFinish[] {
  if ((event.lifecycle?.phase ?? event.status) !== "completed") return [];

  const teams = new Map(event.teams?.map(team => [team.id, team]));
  const stageId = finalStageId(event);
  const boards = event.standings?.filter(board => board.stageId === stageId && !board.lobby && !board.scorecardsOnly) ?? [];
  const standings = (boards.findLast(board => board.computed && !board.recordedOn) ?? boards.at(-1))?.rows ?? [];
  const points = new Map(standings.map(row => [row.teamId, row.points]));
  const official = event.podium ?? [];
  const championId = competitionSmashWinner(event);
  const smashWinner = championId && teams.has(championId) ? championId : undefined;

  const officialSmashPodium = smashWinner && official.some(row => row.rank === 1 && row.teamId === smashWinner)
    && [2, 3].every(rank => official.some(row => row.rank === rank && teams.has(row.teamId)));
  const ordered = smashWinner && !officialSmashPodium
    ? posterStandings([
      ...standings.map(row => ({ id: row.teamId, rank: row.rank, points: row.points })),
      ...official.filter(row => !points.has(row.teamId)).map(row => ({ id: row.teamId, rank: row.rank, points: 0 })),
      ...(!points.has(smashWinner) && !official.some(row => row.teamId === smashWinner)
        ? [{ id: smashWinner, rank: 1, points: 0 }] : []),
    ].filter(row => teams.has(row.id)), "completed", { championTeamId: smashWinner })
      .map(row => ({ teamId: row.team.id, rank: row.rank }))
    : [...official, ...standings.filter(row => !official.some(finish => finish.rank === row.rank || finish.teamId === row.teamId))];

  return ordered.filter(row => row.rank <= 3 && teams.has(row.teamId)).sort((a, b) => a.rank - b.rank).slice(0, 3)
    .map(({ teamId, rank }) => ({
      teamId, rank, name: teams.get(teamId)!.name, points: points.get(teamId),
      logoSrc: event.media?.teamLogos?.[teamId], smashWinner: teamId === smashWinner,
    }));
}
