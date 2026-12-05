import type { Competition, CompetitionStage } from "./competition";

export function competitionSwissStage(stage: CompetitionStage) {
  return /\bswiss\b/i.test(`${stage.format} ${stage.name}`);
}

export function competitionSwissRecord(event: Competition, stage: CompetitionStage) {
  if (!competitionSwissStage(stage)) return [];
  const rows = new Map<string, { id: string; wins: number; losses: number; draws: number }>();
  const teamIds = new Set(event.teams.map(team => team.id));
  const teamName = new Map(event.teams.map(team => [team.id, team.name]));
  for (const series of event.series) {
    const [left, right] = series.teamIds;
    const [first, second] = series.score;
    if (series.stageId !== stage.id || series.status !== "completed" || first == null || second == null ||
      !left || !right || left === right || !teamIds.has(left) || !teamIds.has(right) || first === second && !series.allowDraw) continue;
    for (const [id, outcome] of [[left, Math.sign(first-second)], [right, Math.sign(second-first)]] as const) {
      const row = rows.get(id) ?? {id, wins:0, losses:0, draws:0};
      if (outcome > 0) row.wins++;
      else if (outcome < 0) row.losses++;
      else row.draws++;
      rows.set(id,row);
    }
  }
  return [...rows.values()].sort((a,b) => b.wins-a.wins || a.losses-b.losses ||
    (teamName.get(a.id) ?? a.id).localeCompare(teamName.get(b.id) ?? b.id));
}
