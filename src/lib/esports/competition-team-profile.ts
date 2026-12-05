import type { Competition, CompetitionStanding } from "./competition";
import { competitionPlayerStageTotals } from "./competition-overview";
import { competitionRoster } from "./competition-roster";
import { competitionTeamMatches } from "./competition-scorecard";
import { competitionNamedGroups } from "./competition-standings";
import { competitionSeriesLabel } from "./competition-entity-report";
import { competitionShowsTeamFlags } from "./team-nationality";

export function competitionTeamProfile(event: Competition, teamId: string, preferredStage?: string) {
  const team = event.teams.find(row => row.id === teamId);
  if (!team) return;

  const statistics = (event.statistics ?? []).filter(row => row.teamId === teamId);
  const playerTotals = competitionPlayerStageTotals({ ...event, statistics });
  const teamTotals = new Map(event.teamStatistics?.filter(row => row.teamId === teamId).map(row => [row.stageId,row.metrics]));
  const appearances = new Set([...statistics.map(row => row.stageId), ...teamTotals.keys()]);
  const series = event.series.filter(row => row.teamIds.includes(teamId));
  const teamNames = new Map(event.teams.map(row => [row.id, row.name]));
  for (const row of series) appearances.add(row.stageId);
  for (const row of event.brMatches) if (row.results.some(score => score.teamId === teamId)) appearances.add(row.stageId);
  for (const row of event.matchStandings ?? []) if (row.rows.some(score => score.teamId === teamId)) appearances.add(row.stageId);
  for (const row of event.fixtures ?? []) if (!row.cancelled && row.match?.teamIds.includes(teamId)) appearances.add(row.stageId);
  const standings = new Map<string, { board: CompetitionStanding; row: CompetitionStanding["rows"][number] }>();
  for (const board of event.standings) {
    const row = board.rows.find(row => row.teamId === teamId);
    if (!row) continue;
    appearances.add(board.stageId);
    const previous = standings.get(board.stageId)?.board;
    if (!previous || (board.throughMatch ?? 0) >= (previous.throughMatch ?? 0)) standings.set(board.stageId,{board,row});
  }
  for (const stage of event.stages) {
    if (stage.groups?.some(group => group.teamIds.includes(teamId)) || stage.eliminatedTeamIds?.includes(teamId)) appearances.add(stage.id);
    for (const route of stage.advancement ?? []) if (route.teamIds.includes(teamId)) {
      appearances.add(stage.id);
      appearances.add(route.targetStageId);
    }
  }
  const roster = competitionRoster(team);
  const players = new Map(roster.map(player => [player.id,player.name]));
  const stages = event.stages.filter(stage => appearances.has(stage.id)).map(stage => ({
    id:stage.id, name:stage.name,
    groups:competitionNamedGroups(stage).filter(group => group.teamIds.includes(teamId)).map(group => group.name),
    standing:standings.get(stage.id)?.row,
    stats:teamTotals.get(stage.id),
    players:playerTotals.filter(row => row.stageId === stage.id && players.has(row.playerId))
      .map(row => ({ id:row.playerId, name:players.get(row.playerId)!, metrics:row.metrics })),
  }));
  const stageId = stages.find(stage => stage.id === preferredStage)?.id ?? stages.at(-1)?.id;
  return {
    team:{id:team.id,name:team.name,code:team.code,countryCode:team.countryCode,qualification:team.qualification,roster,
      logo:event.media?.teamLogos?.[teamId]},
    format:event.format, showTeamFlags:competitionShowsTeamFlags(event),
    stages, stageId, matches:stageId ? competitionTeamMatches(event,stageId,teamId) ?? [] : [], metricOrder:event.metricOrder,
    series:series.map(row => ({ id:row.id, stageId:row.stageId, label:competitionSeriesLabel(row,teamNames), startsAt:row.startsAt, status:row.status })),
  };
}

export type CompetitionTeamProfile = NonNullable<ReturnType<typeof competitionTeamProfile>>;
