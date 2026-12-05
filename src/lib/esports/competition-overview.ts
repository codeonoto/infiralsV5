import type { Competition } from "./competition";

type PlayerStatistic = NonNullable<Competition["statistics"]>[number];

function playerStatisticKey(row: PlayerStatistic) {
  return JSON.stringify([row.stageId, row.teamId, row.playerId, row.matchId]);
}

/** Legacy imports can give the same player record different IDs. */
export function competitionPlayerStatistics(event: Competition, stageId?: string): PlayerStatistic[] {
  const groups = new Map<string, PlayerStatistic[]>();
  for (const row of event.statistics ?? []) {
    if (stageId && row.stageId !== stageId) continue;
    const key = playerStatisticKey(row);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return Array.from(groups.values(), ([first, ...duplicates]) => {
    if (!duplicates.length && (event.format !== "battle-royale" || first.metrics.kills == null)) return first;
    const metrics = { ...first.metrics };
    const conflicts = new Set<string>();
    for (const row of duplicates) for (const [key, value] of Object.entries(row.metrics)) {
      if (value != null && metrics[key] != null && metrics[key] !== value) conflicts.add(key);
      if (metrics[key] == null) metrics[key] = value;
    }
    for (const key of conflicts) metrics[key] = null;
    if (event.format === "battle-royale" && metrics.kills != null && !conflicts.has("eliminations")) {
      metrics.eliminations ??= metrics.kills;
      if (metrics.eliminations === metrics.kills) delete metrics.kills;
    }
    return { ...first, metrics };
  });
}

const additiveMetrics = ["eliminations", "kills", "damage", "knocks", "assists", "survivalSeconds", "deaths"];
const additiveEventMetrics = new Set([...additiveMetrics, "matches", "zeroEliminationMatches",
  "fivePlusEliminationMatches", "headshots", "plants", "defuses"]);

type StageStatistic = { teamId: string; playerId?: string; stageId: string; metrics: PlayerStatistic["metrics"] };

export function competitionCombinedStageStatistics<T extends StageStatistic>(rows: readonly T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = JSON.stringify([row.teamId, row.playerId]);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }

  return Array.from(groups.values(), group => {
    const byStage = new Map<string, StageStatistic["metrics"][]>();
    for (const row of group) {
      const duplicates = byStage.get(row.stageId);
      if (duplicates) duplicates.push(row.metrics);
      else byStage.set(row.stageId, [row.metrics]);
    }
    const keys = new Set(group.flatMap(row => Object.keys(row.metrics)));
    const stages = Array.from(byStage.values(), duplicates => {
      const metrics: StageStatistic["metrics"] = {};
      for (const key of keys) {
        const values = new Set(duplicates.flatMap(row => row[key] == null ? [] : [row[key]]));
        metrics[key] = values.size === 1 ? [...values][0] : null;
      }
      return metrics;
    });
    const metrics: StageStatistic["metrics"] = {};
    for (const key of keys) {
      const values = stages.map(stage => stage[key]);
      if (stages.length === 1) metrics[key] = values[0];
      else if (values.some(value => value == null)) metrics[key] = null;
      else if (key === "mostEliminations") metrics[key] = Math.max(...values as number[]);
      else if (additiveEventMetrics.has(key)) metrics[key] = (values as number[]).reduce((sum, value) => sum + value, 0);
      else if (key === "averageSurvivalSeconds" && stages.every(stage => (stage.matches ?? 0) > 0)) {
        const matches = stages.reduce((sum, stage) => sum + stage.matches!, 0);
        metrics[key] = stages.reduce((sum, stage) => sum + stage.averageSurvivalSeconds! * stage.matches!, 0) / matches;
      } else metrics[key] = null;
    }
    return { ...group[0], metrics };
  });
}

function matchTotals(rows: PlayerStatistic[], battleRoyale: boolean): PlayerStatistic["metrics"] {
  const metrics: PlayerStatistic["metrics"] = { matches: rows.length };
  for (const key of battleRoyale ? additiveMetrics : ["eliminations"]) {
    const values = rows.map(row => row.metrics[key]);
    if (values.some(value => value !== undefined)) metrics[key] = values.every(value => value != null)
      ? values.reduce((sum, value) => sum + value, 0) : null;
  }
  if (battleRoyale && metrics.eliminations != null) {
    const eliminations = rows.map(row => row.metrics.eliminations!);
    metrics.mostEliminations = Math.max(...eliminations);
    metrics.zeroEliminationMatches = eliminations.filter(value => value === 0).length;
    metrics.fivePlusEliminationMatches = eliminations.filter(value => value >= 5).length;
  }
  if (battleRoyale && metrics.survivalSeconds != null) metrics.averageSurvivalSeconds = metrics.survivalSeconds / rows.length;
  return metrics;
}

/** Prefer source totals and fill gaps with recorded match reports. */
export function competitionPlayerStageTotals(event: Competition, stageId?: string): PlayerStatistic[] {
  const published = new Map<string, PlayerStatistic>();
  const byPlayer = new Map<string, PlayerStatistic[]>();
  const battleRoyale = event.format === "battle-royale";
  for (const row of competitionPlayerStatistics(event, stageId)) {
    const key = playerStatisticKey({ ...row, matchId: null });
    if (row.matchId === null) published.set(key, row);
    else if (battleRoyale || "eliminations" in row.metrics) {
      const matches = byPlayer.get(key);
      if (matches) matches.push(row);
      else byPlayer.set(key, [row]);
    }
  }
  for (const [key, rows] of byPlayer) {
    const stage = published.get(key);
    if (stage && (!battleRoyale || stage.metrics.matches !== rows.length)) continue;
    const totals = matchTotals(rows, battleRoyale);
    if (!stage) published.set(key, { ...rows[0], id: key, matchId: null, metrics: totals });
    else {
      const metrics = { ...stage.metrics };
      const edited = new Set(rows.flatMap(row => row.editedMetrics ?? []));
      if (edited.has("eliminations")) {
        for (const field of ["mostEliminations", "zeroEliminationMatches", "fivePlusEliminationMatches"]) edited.add(field);
        delete metrics.kills;
      }
      if (edited.has("survivalSeconds")) {
        edited.add("averageSurvivalSeconds");
      }
      for (const field of edited) metrics[field] = totals[field] ?? null;
      if (!additiveMetrics.some(field => metrics[field] != null && totals[field] != null && metrics[field] !== totals[field])) {
        for (const [field, value] of Object.entries(totals)) if (metrics[field] == null && value != null) metrics[field] = value;
      }
      published.set(key, { ...stage, metrics });
    }
  }
  return [...published.values()].sort((a, b) => (b.metrics.eliminations ?? -1) - (a.metrics.eliminations ?? -1));
}

export function competitionTopEliminators(event: Competition) {
  const stageId = event.lifecycle?.stageId ?? event.stages.at(-1)?.id;
  if (!stageId) return [];
  return competitionPlayerStageTotals(event, stageId)
    .filter(row => typeof row.metrics.eliminations === "number")
    .slice(0, 5);
}
