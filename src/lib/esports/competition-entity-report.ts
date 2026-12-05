import type { Competition } from "./competition";
import { competitionBattleRoyaleResults } from "./competition-live-view";
import { competitionPlayerStageTotals, competitionPlayerStatistics } from "./competition-overview";
import { competitionRoster } from "./competition-roster";
import { competitionScorecard } from "./competition-scorecard";
import { competitionShowsTeamFlags } from "./team-nationality";
import { competitionPlayerRadars } from "./competition-report-charts";
import { competitionPlayerMetricColumns, statMetricOptions } from "./competition-stat-filters";

function reportTeams(event: Competition, ids: Iterable<string | null>) {
  const selected = new Set(ids);
  return event.teams.filter(team => selected.has(team.id)).map(({ id, name, countryCode }) => ({
    id, name, countryCode, logo: event.media?.teamLogos?.[id],
  }));
}

export function competitionSeriesLabel(series: Competition["series"][number], teamNames: ReadonlyMap<string, string>) {
  return series.teamIds.map(teamId => teamId && teamNames.get(teamId) || "TBD").join(" vs ");
}

export function competitionStageMatches(event: Competition, stageId: string) {
  const names = new Map(event.teams.map(team => [team.id, team.name]));
  const teamInfo = new Map(reportTeams(event,names.keys()).map(team => [team.id,team]));
  const mapNames = new Map([...(event.matchStandings ?? []),...event.brMatches].filter(row => row.stageId === stageId).map(row => [row.id,row.map]));
  const matches = new Map<string, { id: string; label: string; startsAt: string | null; status: string; map?: string;
    number?: number; dayNumber?: number; winner?: ReturnType<typeof reportTeams>[number]; points?: number | null; finishPoints?: number | null;
    maps?: { id:string; name:string; winner?: string }[] }>();
  for (const match of event.fixtures ?? []) {
    if (match.stageId === stageId) matches.set(match.id, { id: match.id, label: match.label, startsAt: match.startsAt,
      status: match.cancelled ? "Cancelled" : "Scheduled", map:match.match?.map, number:match.match?.number });
  }
  for (const match of event.series) {
    if (match.stageId === stageId) matches.set(match.id, { id: match.id, label: competitionSeriesLabel(match, names), startsAt: match.startsAt,
      status: match.status, map:match.maps.length === 1 ? match.maps[0].name : undefined,
      maps:match.maps.map(map => ({id:map.id,name:map.name,winner:map.winnerId ? names.get(map.winnerId) : undefined})) });
  }
  for (const match of competitionBattleRoyaleResults(event)) {
    if (match.stageId !== stageId) continue;
    const fixture = matches.get(match.id);
    const winner = match.detail === "Match winner" && match.teamId ? teamInfo.get(match.teamId) : undefined;
    matches.set(match.id, { ...fixture,id:match.id,label:match.label, startsAt:match.date ?? match.playedOn ?? fixture?.startsAt ?? null,
      status:"Results",map:mapNames.get(match.id) ?? fixture?.map, dayNumber:match.dayNumber, winner,
      ...(winner && { points:match.points,finishPoints:match.finishPoints }) });
  }
  return [...matches.values()].sort((a, b) => (a.startsAt ?? "9999").localeCompare(b.startsAt ?? "9999"));
}

export function competitionStageReport(event: Competition, stageId: string) {
  const stage = event.stages.find(item => item.id === stageId);
  if (!stage) return;
  return {
    type: "stage" as const, name: stage.name, format: stage.format, rules: stage.rules, schedule: stage.schedule,
    groups: stage.groups?.map(group => ({ name: group.name, teams: reportTeams(event, group.teamIds) })),
    advancement: stage.advancement?.map(route => ({ label: route.label, places: route.places,
      target: event.stages.find(item => item.id === route.targetStageId)?.name, stageId: route.targetStageId,
      scope:route.scope, points:route.points, teams:reportTeams(event,route.teamIds) })),
    flags: competitionShowsTeamFlags(event), matches: competitionStageMatches(event, stageId),
  };
}

export function competitionPlayerReport(event: Competition, teamId: string, playerId: string) {
  const team = event.teams.find(item => item.id === teamId);
  const player = team && competitionRoster(team).find(item => item.id === playerId);
  if (!team || !player) return;
  const teamStatistics = competitionPlayerStatistics({ ...event, statistics: event.statistics?.filter(row => row.teamId === teamId) });
  const statistics = teamStatistics.filter(row => row.playerId === playerId);
  const teamTotals = competitionPlayerStageTotals({ ...event, statistics:teamStatistics });
  const totals = new Map(teamTotals.filter(row => row.playerId === playerId).map(row => [row.stageId, row.metrics]));
  const byStage = new Map<string, typeof statistics>();
  for (const row of statistics) {
    if (!row.matchId) continue;
    const rows = byStage.get(row.stageId);
    if (rows) rows.push(row);
    else byStage.set(row.stageId, [row]);
  }
  const matchIds = new Set(statistics.flatMap(row => row.matchId ? [row.matchId] : []));
  const matchInfo = new Map<string,{label:string; map?:string}>();
  if (matchIds.size) {
    for (const row of event.fixtures ?? []) if (matchIds.has(row.id)) matchInfo.set(row.id,{label:row.label,map:row.match?.map});
    const maps = new Map([...event.brMatches, ...(event.matchStandings ?? [])].filter(row => matchIds.has(row.id)).map(row => [row.id,row.map]));
    for (const row of competitionBattleRoyaleResults(event)) if (matchIds.has(row.id)) matchInfo.set(row.id,{label:row.label,map:maps.get(row.id)});
  }
  if (matchIds.size && event.series.length) {
    const teams = new Map(event.teams.map(team => [team.id,team.name]));
    for (const series of event.series) if (matchIds.has(series.id)) matchInfo.set(series.id,{
      label:competitionSeriesLabel(series,teams),map:series.maps.length === 1 ? series.maps[0].name : undefined,
    });
  }
  const stages = event.stages.filter(stage => totals.has(stage.id) || byStage.has(stage.id)).map(stage => {
    const metrics = totals.get(stage.id);
    const available = metrics ? statMetricOptions([{metrics}]) : [];
    const columns = available.length ? competitionPlayerMetricColumns(event.format, available, event.metricOrder?.player, true) : [];
    const players = teamTotals.filter(row => row.stageId === stage.id).map(row =>
      ({id:row.playerId,name:row.playerId,metrics:row.metrics}));
    const radar = columns.length ? competitionPlayerRadars(players,columns).find(row => row.id === playerId)?.axes : undefined;
    return {
      id:stage.id, name:stage.name, metrics, radar,
      matches:(byStage.get(stage.id) ?? []).flatMap(row => row.matchId
        ? [{id:row.id,matchId:row.matchId,...matchInfo.get(row.matchId),metrics:row.metrics}] : []),
    };
  });
  const available = statMetricOptions(teamTotals.filter(row => row.playerId === playerId));
  return { type: "player" as const, player: { id: player.id, name: player.name, role: player.role, isIgl: player.isIgl, isStaff: player.isStaff },
    team: { id: team.id, name: team.name }, stages,
    metricOrder: competitionPlayerMetricColumns(event.format, available, event.metricOrder?.player, true) };
}

export function competitionMatchReport(event: Competition, matchId: string) {
  const stageContext = (stageId: string) => {
    const stage = event.stages.find(item => item.id === stageId);
    return { id: stageId, name: stage?.name };
  };
  const card = competitionScorecard(event, matchId);
  const flags = competitionShowsTeamFlags(event);
  if (card) {
    const result = competitionBattleRoyaleResults(event).find(match => match.id === matchId);
    return { type: "scorecard" as const, card, result, stage: stageContext(card.stageId), flags,
      teams: reportTeams(event, card.rows.map(row => row.teamId)) };
  }
  const series = event.series.find(match => match.id === matchId);
  if (series) {
    const { id, stageId, teamIds, startsAt, bestOf, score, status, maps, sourceUrl, veto, mapAdvantage } = series;
    const teamRosters = new Map(event.teams.filter(team => teamIds.includes(team.id))
      .map(team => [team.id,new Map(team.roster.map(player => [player.id,player.name]))]));
    const publicMaps = maps.map(({ id, name, mode, score, winnerId, roundWinners, agentPicks }) => ({
      id,name,mode,score,winnerId,roundWinners,
      players:agentPicks?.flatMap(pick => {
        const label = teamRosters.get(pick.teamId)?.get(pick.playerId);
        return label ? [{...pick,label}] : [];
      }),
    }));
    return { type: "series" as const, stage: stageContext(stageId), flags, teams: reportTeams(event, teamIds),
      series: { id, stageId, teamIds, startsAt, bestOf, score, status, maps:publicMaps, sourceUrl, veto, mapAdvantage } };
  }
  const fixture = event.fixtures?.find(match => match.id === matchId);
  if (!fixture) return;
  const { id, label, startsAt, cancelled, stageId, broadcastUrl, resultImageUrl, teamListImageUrl, match } = fixture;
  return { type: "fixture" as const, stage: stageContext(stageId), flags, teams: reportTeams(event, match?.teamIds ?? []),
    fixture: { id, label, startsAt, cancelled, broadcastUrl, resultImageUrl, teamListImageUrl, map: match?.map } };
}

export type CompetitionEntityReportData = NonNullable<ReturnType<typeof competitionStageReport> |
  ReturnType<typeof competitionPlayerReport> | ReturnType<typeof competitionMatchReport>>;
