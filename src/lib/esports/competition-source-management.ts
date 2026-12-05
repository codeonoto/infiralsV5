import { allowedSource, canonicalSource } from "./competition-validation.mjs";
import type { Competition, CompetitionSource } from "./competition";

type SourceReference = { sourceUrl?: string };
const resultFields = ["brMatches", "standings", "matchStandings", "fixtures", "statistics", "teamStatistics"] as const;
export const competitionSourceOptions = (sources: CompetitionSource[], current?: string) =>
  sources.filter(source => !source.retired || source.url === current).map(source => ({ value: source.url, label: source.label }));

export function countCompetitionSourceReferences(event: Competition, url: string) {
  const matches = (row: SourceReference) => row.sourceUrl === url;
  return {
    results: resultFields.reduce((total, field) => total + (event[field]?.filter(matches).length ?? 0), 0) +
      event.series.filter(matches).length + event.series.reduce((total, series) => total + series.maps.filter(matches).length, 0),
    broadcasts: event.broadcasts?.filter(matches).length ?? 0,
    evidence: event.evidence.filter(matches).length,
    awards: event.awards.filter(matches).length,
    liveStatus: Number(event.lifecycle?.sourceUrl === url),
    reports: event.importReceipts?.filter(matches).length ?? 0,
  };
}

export function editCompetitionSource(event: Competition, existing: string | null, input: { label: string; url: string }, checkedAt: string, confirmed: boolean): Competition {
  const previous = event.sources.find(source => source.url === existing);
  if (existing && (!previous || previous.retired)) throw Error("Choose an active source.");
  const label = input.label.trim();
  if (!label || label.length > 300) throw Error("Enter a source name.");
  if (previous?.url === input.url.trim()) {
    if (label !== previous.label && !allowedSource(previous.url, event.game)) throw Error("Replace this archived URL with an approved source before editing its label.");
    return { ...event, sources: event.sources.map(source => source === previous ? { ...source, label } : source) };
  }
  if (!allowedSource(input.url.trim(), event.game)) throw Error("Use an approved source for this game.");
  const url = canonicalSource(input.url.trim());
  const next = { label, url, checkedAt };
  if (previous?.url === url) return editCompetitionSource(event, existing, { label, url }, checkedAt, confirmed);
  const registered = event.sources.find(source => source.url === url);
  if (registered?.retired || !previous && registered) throw Error("That URL is already registered.");
  if (!previous) {
    if (event.sources.length >= 2000) throw Error("Remove an unused source before adding another.");
    return { ...event, sources: [...event.sources, next] };
  }

  const references = countCompetitionSourceReferences(event, previous.url);
  if (references.results + references.broadcasts + references.evidence + references.awards + references.liveStatus > 0 && !confirmed)
    throw Error("Confirm that the replacement supports the linked records.");
  if (references.reports && !registered && event.sources.length >= 2000) throw Error("The event has reached its registered source limit.");
  const replace = <T extends SourceReference>(row: T): T => row.sourceUrl === previous.url ? { ...row, sourceUrl: url } : row;
  const replacement = registered ? [] : [next];
  const sources = event.sources.flatMap(source => {
    if (source !== previous) return [source];
    return references.reports ? [...replacement, { ...source, retired: true as const }] : replacement;
  });
  return {
    ...event, sources, evidence: event.evidence.map(replace), brMatches: event.brMatches.map(replace),
    standings: event.standings.map(replace), awards: event.awards.map(replace),
    series: event.series.map(series => ({ ...replace(series), maps: series.maps.map(replace) })),
    ...(event.fixtures && { fixtures: event.fixtures.map(replace) }),
    ...(event.matchStandings && { matchStandings: event.matchStandings.map(replace) }),
    ...(event.statistics && { statistics: event.statistics.map(replace) }),
    ...(event.teamStatistics && { teamStatistics: event.teamStatistics.map(replace) }),
    ...(event.broadcasts && { broadcasts: event.broadcasts.map(replace) }),
    ...(event.lifecycle && { lifecycle: replace(event.lifecycle) }),
  };
}

export function removeCompetitionSource(event: Competition, url: string) {
  if (Object.values(countCompetitionSourceReferences(event, url)).some(Boolean)) throw Error("This source is linked to event records.");
  const sources = event.sources.filter(source => source.url !== url);
  if (!sources.some(source => !source.retired)) throw Error("Keep at least one active source.");
  return { ...event, sources };
}
