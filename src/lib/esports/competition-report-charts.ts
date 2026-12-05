import type { CompetitionTeamMatch } from "./competition-scorecard";

function recordedMatchPoints(total: number | null) {
  return typeof total === "number" && Number.isFinite(total) ? total : null;
}

export function competitionPointsByMatch(rows: readonly CompetitionTeamMatch[]) {
  const dated = rows.every(row => row.date);
  const days = new Map<string, CompetitionTeamMatch[]>();
  for (const row of rows) {
    const date = (dated && row.date) || "";
    const matches = days.get(date) ?? [];
    matches.push(row);
    days.set(date,matches);
  }

  const ordered: CompetitionTeamMatch[] = [];
  for (const date of Array.from(days.keys()).sort()) {
    const matches = days.get(date)!;
    if (matches.length < 2) {
      ordered.push(...matches);
      continue;
    }
    const numbered = new Set(matches.map(row => row.number));
    const byNumber = !numbered.has(undefined) && numbered.size === matches.length;
    const entries = matches.map(row => ({row, order:byNumber ? row.number! : row.match.date?.includes("T") ? Date.parse(row.match.date) : NaN}));
    if (entries.some(entry => !Number.isFinite(entry.order)) || new Set(entries.map(entry => entry.order)).size < matches.length) return [];
    ordered.push(...entries.sort((a,b) => a.order-b.order).map(entry => entry.row));
  }
  return ordered.map(row => ({ id:row.match.id, title:row.match.label, number:row.number, date:row.date, points:recordedMatchPoints(row.total) }));
}

export function competitionPointsByMap(rows: readonly CompetitionTeamMatch[]) {
  const maps = new Map<string, { label:string; total:number; matches:number }>();
  for (const row of rows) {
    const points = recordedMatchPoints(row.total);
    const map = row.map.trim();
    if (points === null || !map) continue;
    const key = map.toLowerCase();
    const entry = maps.get(key) ?? {label:map,total:0,matches:0};
    entry.total += points;
    entry.matches++;
    maps.set(key,entry);
  }
  return Array.from(maps,([id,{label,total,matches}]) => ({id,label,matches,average:total/matches}))
    .sort((a,b) => b.average-a.average || a.label.localeCompare(b.label));
}

type PlayerMetrics = { id:string; name:string; metrics:Record<string, number | null | undefined> };

export type PlayerRadarAxis = { key: string; ratio: number | null };

export function competitionPlayerRadars(players: readonly PlayerMetrics[], columns: readonly string[]) {
  const series = columns.map(key => ({ key, values:players.map(player => recordedMatchPoints(player.metrics[key] ?? null)) }));
  if (series.length === 2 && columns.includes("matches")) {
    const finish = series.find(metric => metric.key === "eliminations" || metric.key === "kills");
    if (finish) {
      const values = finish.values.map((value,index) => {
        const matches = players[index].metrics.matches;
        return value !== null && matches && matches > 0 ? value / matches : null;
      });
      if (values.some(value => value !== null)) series.push({ key:`${finish.key}PerMatch`, values });
    }
  }

  // Each axis uses one scale across the team for the selected stage.
  const axes = series.slice(0,6).map(metric => ({ ...metric, max:Math.max(0,...metric.values.map(value => value ?? 0)) || 1 }));
  return players.map(({id,name}, index) => ({
    id, name,
    stats:series.flatMap(({key,values}) => values[index] === null ? [] : [{key,value:values[index]}]),
    axes:axes.map(({key,values,max}) => ({key,ratio:values[index] === null ? null : values[index]/max})),
  }));
}
