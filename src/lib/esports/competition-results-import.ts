import type { Competition, CompetitionSeries } from "./competition";
import { allowedSource, validateCompetition } from "./competition-validation.mjs";
import { applyCompetitionScoring } from "./competition-scoring.mjs";
import { parseCsvRows, scorecardCsvColumns } from "./scorecard-csv";

export const resultsImportLimit = 2 * 1024 * 1024;
type Scorecard = Competition["brMatches"][number];
type ResultDifference = { id: string; label: string; before: string; after: string };
type ResultChange = { id: string; match: string; differences: ResultDifference[] };

function whole(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : NaN;
}

function readScorecards(event: Competition, text: string, sourceUrl: string) {
  const lines = parseCsvRows(text.replace(/^\uFEFF/, ""));
  if (JSON.stringify(lines.shift()) !== JSON.stringify(scorecardCsvColumns)) throw Error("Keep the exported scorecard CSV columns.");
  const scores = new Map<string, Map<string, Scorecard["results"][number]>>();
  for (const [index, row] of lines.entries()) {
    if (row.length !== scorecardCsvColumns.length) throw Error(`Row ${index + 2} has the wrong column count.`);
    const [id, teamId, place, eliminations, points] = row.map(cell => cell.trim());
    const result = { teamId, placement: whole(place), eliminations: whole(eliminations), points: points ? whole(points) : null };
    if (!id || !teamId || !Number.isFinite(result.placement) || !Number.isFinite(result.eliminations) ||
        result.points !== null && !Number.isFinite(result.points)) throw Error(`Check the IDs and whole-number scores in row ${index + 2}.`);
    const teams = scores.get(id) ?? new Map();
    if (teams.has(teamId)) throw Error(`Team ${teamId} appears twice for match ${id}.`);
    teams.set(teamId, result);
    scores.set(id, teams);
  }
  if (!scores.size) throw Error("Add at least one scorecard to the CSV.");
  return [...scores].map(([id, scores]) => {
    const before = event.brMatches.find(match => match.id === id);
    const fixture = event.fixtures?.find(match => match.id === id && match.match && !match.cancelled);
    if (!before && !fixture?.match) throw Error(`Match ${id} must already exist in this event.`);
    const teamIds = before?.results.map(result => result.teamId) ?? fixture!.match!.teamIds;
    if (teamIds.length !== scores.size || teamIds.some(teamId => !scores.has(teamId))) throw Error(`Include every registered team for match ${id}.`);
    const stageId = before?.stageId ?? fixture!.stageId;
    const scoring = event.stages.find(stage => stage.id === stageId)?.scoring;
    const results = teamIds.map(teamId => {
      const score = scores.get(teamId)!;
      const old = before?.results.find(result => result.teamId === teamId);
      if (!scoring && score.points === null && old && old.points !== null &&
        (old.placement !== score.placement || old.eliminations !== score.eliminations)) throw Error(`Enter the revised points for ${teamId} in match ${id}.`);
      return { ...score, ...(old?.bonusPoints !== undefined && { bonusPoints: old.bonusPoints }),
        points: score.points ?? (old?.placement === score.placement && old.eliminations === score.eliminations ? old.points : null) };
    });
    const match: Scorecard = before ?? { id, stageId, startsAt: fixture!.startsAt, number: fixture!.match!.number,
      map: fixture!.match!.map, expectedTeams: teamIds.length, sourceUrl, results: [] };
    return { ...match, sourceUrl, results };
  });
}

function readSeries(event: Competition, text: string, sourceUrl: string): CompetitionSeries[] {
  const value = JSON.parse(text);
  if (value?.eventId !== event.id || !Array.isArray(value.series) || !value.series.length || value.series.length > 2000)
    throw Error("Include this event ID and at least one registered series.");
  const seen = new Set<string>();
  return value.series.map((row: Partial<CompetitionSeries>) => {
    const current = row && event.series.find(item => item.id === row.id);
    if (!current || seen.has(current.id)) throw Error("Use each registered series ID once.");
    if (!Array.isArray(row.score) || row.score.length !== 2 || row.maps !== undefined &&
        (!Array.isArray(row.maps) || row.maps.some(map => !map || typeof map !== "object")))
      throw Error(`Check the series score and map results for ${current.id}.`);
    seen.add(current.id);
    const previousMaps = new Map(current.maps.map(map => [map.id, map]));
    const maps = row.maps === undefined ? current.maps : row.maps.map(map => {
      const previous = previousMaps.get(map.id);
      const details = previous?.name === map.name ? previous : undefined;
      return {id:map.id,name:map.name,mode:map.mode,score:map.score,winnerId:map.winnerId,status:map.status,sourceUrl,
        agentPicks:details?.agentPicks, roundWinners:details?.roundWinners};
    });
    return { ...current, sourceUrl, score: row.score, status: "completed", maps };
  });
}

export async function prepareCompetitionResultsImport(event: Competition, text: string, reference: string, sourceUrl: string, checkedAt: string) {
  if (!text.trim() || text.length > resultsImportLimit) throw Error("Enter a results file smaller than 2 MB.");
  if (!reference.trim() || reference.trim().length > 160) throw Error("Enter the source report ID or reference.");
  if (!allowedSource(sourceUrl, event.game) || !event.sources.some(source => source.url === sourceUrl && !source.retired)) throw Error("Choose an active registered source for this game.");
  if (!Number.isFinite(Date.parse(checkedAt))) throw Error("Check the source report timestamp.");
  const br = event.format === "battle-royale";
  const incoming = br ? readScorecards(event, text, sourceUrl) : readSeries(event, text, sourceUrl);
  const normalized = text.replace(/^\uFEFF/, "").trim();
  const fingerprint = br ? JSON.stringify(parseCsvRows(normalized).map(row => row.map(cell => cell.trim())).sort((a, b) => a.join().localeCompare(b.join())))
    : JSON.stringify(JSON.parse(normalized));
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(fingerprint))),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const prev = event.importReceipts?.find(item => item.sourceUrl === sourceUrl && item.reference === reference.trim());
  if (prev) throw Error(prev.digest === digest ? "This source report is already in the draft history." : "That source reference has different results. Use a new reference for a correction.");
  if ((event.importReceipts?.length ?? 0) >= 250) throw Error("This event has reached its source report limit.");

  const byId = new Map(incoming.map(match => [match.id, match]));
  const document: Competition = br ? { ...event, brMatches: [
    ...event.brMatches.map(match => byId.get(match.id) as Scorecard ?? match),
    ...incoming.filter(match => !event.brMatches.some(current => current.id === match.id)) as Scorecard[],
  ] } : { ...event, series: event.series.map(series => byId.get(series.id) as CompetitionSeries ?? series) };
  const scored = applyCompetitionScoring(document);
  const issues = validateCompetition(scored, { historicalSources: event.sources });
  if (issues.length) throw Error(issues.join(" "));
  const changes: ResultChange[] = [];
  const teamNames = new Map(event.teams.map(team => [team.id, team.name]));
  for (const result of incoming) {
    if ("results" in result) {
      const before = event.brMatches.find(match => match.id === result.id);
      const after = scored.brMatches.find(match => match.id === result.id)!;
      const label = (row: Scorecard["results"][number]) => `Place ${row.placement ?? "—"} · ${row.eliminations ?? "—"} elims · ${row.points ?? "—"} pts`;
      const previous = new Map(before?.results.map(row => [row.teamId, label(row)]));
      const differences = after.results.flatMap(row => {
        const old = previous.get(row.teamId) ?? "Scheduled";
        const proposed = label(row);
        return old === proposed ? [] : [{ id: row.teamId, label: teamNames.get(row.teamId) ?? row.teamId, before: old, after: proposed }];
      });
      if (differences.length) changes.push({ id: result.id,
        match: `Match ${result.number ?? result.map}${result.number ? ` · ${result.map}` : ""}`, differences });
    } else {
      const before = event.series.find(series => series.id === result.id)!;
      const scoreLabel = (score: CompetitionSeries["score"]) => score.every(point => point !== null) ? score.join(" – ") : "Result pending";
      const seriesLabel = (series: CompetitionSeries) => `${scoreLabel(series.score)} · ${series.status}`;
      const mapLabel = (map?: CompetitionSeries["maps"][number]) => map
        ? [map.name, map.mode, scoreLabel(map.score), map.status, map.winnerId && teamNames.get(map.winnerId)].filter(Boolean).join(" · ") : "—";
      const differences: ResultDifference[] = [];
      if (seriesLabel(before) !== seriesLabel(result)) differences.push({ id: "series", label: "Series result", before: seriesLabel(before), after: seriesLabel(result) });
      const beforeMaps = new Map(before.maps.map(map => [map.id, map]));
      const afterMaps = new Map(result.maps.map(map => [map.id, map]));
      for (const [index, id] of [...new Set([...beforeMaps.keys(), ...afterMaps.keys()])].entries()) {
        const old = mapLabel(beforeMaps.get(id));
        const proposed = mapLabel(afterMaps.get(id));
        if (old !== proposed) differences.push({ id: `map-${id}`, label: `Map ${index + 1}`, before: old, after: proposed });
      }
      if (differences.length) changes.push({ id: result.id, differences,
        match: before.teamIds.map(id => teamNames.get(id ?? "") ?? "Pending team").join(" vs ") });
    }
  }
  if (!changes.length) throw Error("These results already match the draft.");
  scored.importReceipts = [...event.importReceipts ?? [], { reference: reference.trim(), sourceUrl, checkedAt, digest, matches: changes.length }];
  return { document: scored, changes };
}
