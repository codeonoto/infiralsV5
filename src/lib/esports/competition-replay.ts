import type { Competition } from "./competition";
import { competitionLiveView, type FeedResult } from "./competition-live-view";
import { competitionStageBoards } from "./competition-standings";
import { esportsIsoDay } from "./date-time";
import { youtubeVideoId } from "./youtube";

export function competitionReplayBroadcasts(event: Competition): NonNullable<Competition["broadcasts"]> {
  const published = (event.broadcasts ?? []).filter(row => row.kind === "recording" || row.kind === "live" && youtubeVideoId(row.url));
  const date = (row: typeof published[number]) => row.airedOn ?? (row.startsAt ? esportsIsoDay(row.startsAt) : undefined);
  const key = (url: string, stage?: string | null, day?: string) => JSON.stringify([youtubeVideoId(url) ?? url, stage, day]);
  // A match fixture can supply the video when a separate recording entry was never added.
  const scopes = new Set(published.map(row => key(row.url, row.stageId, date(row))));
  const recordings: NonNullable<Competition["broadcasts"]> = published.map(row => ({ ...row, airedOn:date(row), kind:"recording" }));
  for (const fixture of event.fixtures ?? []) {
    const url = fixture.broadcastUrl;
    if (!url || !youtubeVideoId(url) || fixture.cancelled) continue;
    const day = fixture.startsAt ? esportsIsoDay(fixture.startsAt) : undefined;
    const scope = key(url, fixture.stageId, day);
    if (scopes.has(scope) || scopes.has(key(url, undefined, day))) continue;
    recordings.push({ id: `fixture:${fixture.id}`, title: fixture.label, url, sourceUrl: fixture.sourceUrl,
      stageId: fixture.stageId, matchId: fixture.id, startsAt: fixture.startsAt, airedOn:day, kind:"recording" });
    scopes.add(scope);
  }
  return recordings.toSorted((a, b) => (b.airedOn ?? "").localeCompare(a.airedOn ?? ""));
}

export function competitionReplayMatches(event: Competition, now = Number.POSITIVE_INFINITY, activeId?: string | null): FeedResult[] {
  const { results, pending, undated, upcoming } = competitionLiveView(event, undefined, activeId, now);
  const matches = new Map(results.map(result => [result.id, result]));
  for (const fixture of [...pending, ...undated]) {
    if (!matches.has(fixture.id)) matches.set(fixture.id, { id: fixture.id, stageId: fixture.stageId, label: fixture.label,
      date: fixture.startsAt, playedOn: fixture.startsAt ? esportsIsoDay(fixture.startsAt) : undefined,
      detail: !fixture.startsAt && Number.isFinite(now) ? "Scheduled" : "Result pending", series: fixture.series });
  }
  const time = (match: FeedResult) => Date.parse(match.date ?? match.playedOn ?? "") || 0;
  const order = (match: FeedResult) => Number(/^Match (\d+)/i.exec(match.label)?.[1] ?? 0);
  const recorded = [...matches.values()].sort((a, b) => time(b) - time(a) || (b.dayNumber ?? 0) - (a.dayNumber ?? 0) || order(b) - order(a));
  return [...recorded, ...upcoming.filter(fixture => !matches.has(fixture.id)).map(fixture => ({
    id:fixture.id, stageId:fixture.stageId, label:fixture.label, date:fixture.startsAt,
    playedOn:fixture.startsAt ? esportsIsoDay(fixture.startsAt) : undefined, detail:"Scheduled", series:fixture.series,
  }))];
}

export function competitionReplayBoards(event: Competition, stageId: string) {
  const published = event.standings.filter(board => board.stageId === stageId && !board.recordedOn && board.rows.length > 0);
  if (!published.length) return competitionStageBoards(event, stageId);
  const calculated = published.filter(board => board.computed);
  return [...new Map((calculated.length ? calculated : published).map(board => [board.lobby ?? "", board])).values()];
}
