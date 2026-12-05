import type { Competition, CompetitionLiveMatchResult, CompetitionSeries } from "./competition";
import { competitionFeedDocument } from "./automation-lifecycle.mjs";
import { competitionMatchDate, scorecardStandings } from "./competition-standings";
import { esportsIsoDay } from "./date-time";

type FeedMatch = {
  id: string;
  stageId: string;
  label: string;
  startsAt: string | null;
  series?: CompetitionSeries;
};

export type FeedResult = Omit<CompetitionLiveMatchResult, "stageId"> & {
  stageId?: string;
  series?: CompetitionSeries;
};

export type CompetitionFeedDay = { date: string; number: number };

export function competitionBattleRoyaleResults(event: Competition): CompetitionLiveMatchResult[] {
  const stages = new Map(event.stages.map(stage => [stage.id, stage]));
  const results = event.brMatches.map(match => {
    const winner = match.results.find(row => row.placement === 1);
    const stage = stages.get(match.stageId);
    const pointsPerFinish = stage?.scoring?.eliminationPoints ?? 1;
    const playedOn = competitionMatchDate(match) || stage?.schedule?.days?.find(day => day.day === match.dayNumber)?.date;
    return {
      id: match.id,
      stageId: match.stageId,
      label: match.number ? `Match ${match.number} · ${match.map}` : match.map,
      date: match.startsAt ?? playedOn ?? null,
      playedOn,
      dayNumber: match.dayNumber,
      teamId: winner?.teamId,
      detail: winner ? "Match winner" : "Winner pending",
      points: winner?.points,
      finishPoints: winner && Number.isFinite(winner.eliminations) ? winner.eliminations * pointsPerFinish : null,
    };
  });
  const resolved = new Set(results.map(result => result.id));
  const fixtures = new Map((event.fixtures ?? []).filter(fixture => !fixture.cancelled).map(fixture => [fixture.id, fixture]));
  const scoreboards = (event.matchStandings ?? []).filter(board => !resolved.has(board.id)).map(board => {
    const winner = board.rows.find(row => row.teamId === board.winnerTeamId);
    const leader = winner ?? board.rows.find(row => row.scoreboardRank === 1);
    const fixture = fixtures.get(board.id);
    const date = fixture?.startsAt ?? null;
    return {
      id: board.id,
      stageId: board.stageId,
      label: fixture?.match ? `Match ${fixture.match.number} · ${board.map}` : board.map,
      date,
      playedOn: date ? esportsIsoDay(date) : undefined,
      teamId: leader?.teamId,
      detail: winner ? "Match winner" : "Scoreboard leader",
      points: leader?.points,
      finishPoints: leader?.eliminations,
    };
  });
  return [...results, ...scoreboards];
}

export function competitionLiveDays(event: Competition, stageId: string | null | undefined, results: readonly FeedResult[]): CompetitionFeedDay[] {
  if (!stageId) return [];
  const dates = new Map<string, number | undefined>();
  const addDay = (date?: string, number?: number) => {
    if (date) dates.set(date, number ?? dates.get(date));
  };
  for (const video of event.broadcasts ?? []) {
    if (video.kind === "trailer" || (video.stageId !== stageId && (video.stageId || event.stages.length !== 1))) continue;
    addDay(video.airedOn ?? (video.startsAt ? esportsIsoDay(video.startsAt) : undefined));
  }
  for (const board of event.standings) {
    if (board.stageId === stageId) addDay(board.recordedOn, board.dayNumber);
  }
  for (const result of results) addDay(result.playedOn, result.dayNumber);
  const stage = event.stages.find(stage => stage.id === stageId);
  for (const day of stage?.schedule?.days ?? []) addDay(day.date, day.day);
  return [...dates].sort(([left], [right]) => left.localeCompare(right))
    .map(([date, number], index) => ({ date, number: number ?? index + 1 }));
}

export function competitionLivePublication(event: Competition, now: string): Competition {
  const feed = competitionFeedDocument(event, now) as Competition;
  const stagesWithBoards = new Set(event.standings.map(board => board.stageId));
  const fallback = event.stages.filter(stage => !stagesWithBoards.has(stage.id))
    .flatMap(stage => scorecardStandings(event, stage.id));
  return {
    ...feed,
    standings: [...feed.standings, ...fallback],
    ...(event.format === "battle-royale" && { liveMatchResults: competitionBattleRoyaleResults(event) }),
  };
}

export function competitionLiveView(event: Competition, stageId: string | null | undefined, activeId: string | null | undefined, now: number) {
  const forStage = (row: { stageId: string }) => !stageId || row.stageId === stageId;
  const teams = new Map(event.teams.map(team => [team.id, team.name]));
  const seriesName = (series: CompetitionSeries) => series.teamIds.map(id => (id && teams.get(id)) || "TBD").join(" vs ");
  const battleRoyale = event.liveMatchResults ?? competitionBattleRoyaleResults(event);
  const played = new Set(battleRoyale.map(match => match.id));
  const replays = new Set(event.format === "battle-royale" ? (event.broadcasts ?? [])
    .filter(row => row.kind === "recording").map(row => row.url) : []);
  const fixtures = (event.fixtures ?? []).filter(row => !row.cancelled && !played.has(row.id)
    && (row.match || row.resultImageUrl || !row.broadcastUrl || !replays.has(row.broadcastUrl)
      || Boolean(row.startsAt && Date.parse(row.startsAt) > now)));
  const stages = new Map(event.stages.map(stage => [stage.id, stage]));
  const matchFixtures: FeedMatch[] = fixtures.filter(forStage).map(row => {
    const [prefix, ...parts] = row.label.split(" · ");
    const stageName = stages.get(row.stageId)?.name;
    const label = row.match ? `Match ${row.match.number} · ${row.match.map}`
      : stageName && parts.length && prefix.toLowerCase().endsWith(stageName.toLowerCase()) ? parts.join(" · ") : row.label;
    return { id: row.id, stageId: row.stageId, label, startsAt: row.startsAt };
  });
  const stageSeries = event.series.filter(forStage);
  const seriesFixtures: FeedMatch[] = stageSeries.filter(row => row.status === "scheduled" || row.status === "live")
    .map(row => ({ id: row.id, stageId: row.stageId, label: seriesName(row), startsAt: row.startsAt, series: row }));
  const active = [...matchFixtures, ...seriesFixtures].find(row => row.id === activeId);
  const scheduled = [...matchFixtures, ...seriesFixtures].filter(row => row.id !== activeId && row.series?.status !== "live");
  const upcoming = scheduled.filter(row => row.startsAt && Date.parse(row.startsAt) >= now)
    .sort((left, right) => Date.parse(left.startsAt!) - Date.parse(right.startsAt!));
  const undated = scheduled.filter(row => !row.startsAt);
  const pending = scheduled.filter(row => row.startsAt && Date.parse(row.startsAt) < now)
    .sort((left, right) => Date.parse(right.startsAt!) - Date.parse(left.startsAt!));

  const seriesResults: FeedResult[] = stageSeries.filter(row => row.status === "completed" || row.status === "reported")
    .map(row => ({ id: row.id, stageId: row.stageId, label: seriesName(row), date: row.startsAt,
      playedOn: row.startsAt ? esportsIsoDay(row.startsAt) : undefined,
      detail: row.status === "reported" ? "Reported result" : "Final score", series: row }));
  const results: FeedResult[] = [...battleRoyale.filter(forStage), ...seriesResults].reverse()
    .sort((left, right) => (right.date ?? "").localeCompare(left.date ?? ""));

  const stageBoards = event.standings.filter(forStage);
  const calculated = stageBoards.filter(board => board.computed);
  const latestOverall = stageBoards.findLast(board => !board.lobby && !board.recordedOn && !board.scorecardsOnly);
  const latestBoard = latestOverall ?? stageBoards.at(-1);
  const savedLobbies = event.format === "battle-royale" ? [...new Map(stageBoards
    .filter(board => board.lobby && !board.recordedOn).map(board => [board.lobby, board])).values()] : [];
  const boards = calculated.length ? calculated : savedLobbies.length
    ? [...(latestOverall ? [latestOverall] : []), ...savedLobbies] : latestBoard ? [latestBoard] : [];
  const leaders = boards.length === 1 ? [...boards[0].rows].sort((left, right) => left.rank - right.rank).slice(0, 3) : [];
  const followingStages = event.stages.slice(Math.max(0, event.stages.findIndex(stage => stage.id === stageId) + 1));
  const nextStage = followingStages.find(stage => fixtures.some(row => row.stageId === stage.id &&
    (!row.startsAt || Date.parse(row.startsAt) >= now)) || event.series.some(row => row.stageId === stage.id &&
      row.status === "scheduled" && (!row.startsAt || Date.parse(row.startsAt) >= now)));
  return { active, upcoming, undated, pending, results, boards, leaders, nextStage };
}
