import "server-only";
import { cache } from "react";
import type { AutomationStore } from "./automation-store.mjs";
import type { PublishedCompetition } from "./competition";
import type { GameId } from "./types";
import { esportsGame, esportsHref, isEsportsEventAlias } from "./section-navigation";
import { pubgmWinnerPhotos } from "./event-photos";
import { localPilotPublications, localPilotRepository, stagedEvent } from "./staged-event-server";
import { competitionLivePublication } from "./competition-live-view";
import { competitionEventHref } from "./competition-listing";

export async function withAutomationStore<T>(read: (store: AutomationStore) => T): Promise<T> {
  const { AutomationStore } = await import("./automation-store.mjs");
  const store = new AutomationStore();
  try { return read(store); } finally { store.close(); }
}

// The detail URL stays under /events as an automated competition changes status.
export const publishedScheduledCompetitionPaths = cache(async (): Promise<string[]> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return [];
  const rows = await withAutomationStore(store => store.db.prepare(`
    SELECT id, game FROM events
    WHERE published IS NOT NULL
      AND json_extract(published, '$.supersededBy') IS NULL
      AND coalesce(json_extract(published, '$.lifecycle.phase'), json_extract(published, '$.status')) IN ('ongoing', 'upcoming')
  `).all() as { id: string; game: string }[]);
  const shared = await localPilotPublications();
  const legacyPaths = rows.filter(row => !shared.ids.has(row.id)).flatMap(({ id, game }) => {
    const gameId = esportsGame(game);
    return gameId && !isEsportsEventAlias(gameId, id) ? [competitionEventHref({ id, game: gameId })] : [];
  });
  return [...legacyPaths, ...shared.records.filter(({ published }) =>
    ["ongoing", "upcoming"].includes(published.lifecycle?.phase ?? published.status)).map(competitionEventHref)];
});

// Opt in only after the persistent database and worker have been installed.
export const publishedCompetitions = cache(async (game?: GameId, includePodium = false): Promise<PublishedCompetition[]> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return [];
  const shared = await localPilotPublications(game, true, false, includePodium);
  const records = (await withAutomationStore(store => store.published(true, game, includePodium)) as PublishedCompetition[])
    .filter(record => !shared.ids.has(record.id))
    .filter(record => !isEsportsEventAlias(record.game, record.id));
  if (!records.some(r => r.published.legacyId)) return [...shared.records, ...records];
  const deleted = (await (await import("./studio-server")).publicStudioSnapshot(true)).deleted;
  return [...shared.records, ...await manualMedia(records.filter(r => !r.published.legacyId || !deleted.includes(r.published.legacyId)))];
});

export const publishedCompetition = cache(async (id: string, game: string): Promise<PublishedCompetition | null> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return null;
  const gameId = localPilotRepository() && esportsGame(game);
  if (gameId) {
    const resolved = await stagedEvent(esportsHref(gameId, `events/${id}`),false);
    const shared = resolved?.kind === "redirect" ? await stagedEvent(resolved.path,false) : resolved;
    if (shared) return shared.kind === "publication" ? shared.competition : null;
  }
  const record = await withAutomationStore(store => store.publishedRecord(id, game)) as PublishedCompetition | null;
  if (record?.published.legacyId && (await (await import("./studio-server")).publicStudioSnapshot(true)).deleted.includes(record.published.legacyId)) return null;
  return record;
});

async function manualMedia(records:PublishedCompetition[]):Promise<PublishedCompetition[]>{
  if(!records.some(r=>r.published.legacyId))return records;
  const snapshot=await(await import('./studio-server')).publicStudioSnapshot(true);
  return records.filter(r=>!snapshot.deleted.includes(r.id)).map(r=>{
    const base=snapshot.published.find(p=>p.id===r.id)?.published.event??snapshot.catalog.find(e=>e.id===r.id);
    if(!base)return r;
    const verifiedWinnerArtwork = r.published.status === "completed" && pubgmWinnerPhotos[r.id];
    return {...r,published:{...r.published,media:{logoSrc:base.logoSrc,logoVariants:base.logoVariants,
      ...(!verifiedWinnerArtwork && {bannerSrc:base.bannerSrc,bannerCredit:base.bannerCredit}),
      teamLogos:Object.fromEntries((base.archive?.teams??[]).filter(t=>t.logoSrc).map(t=>[t.id,t.logoSrc!])),...r.published.media}}};
  });
}
export const competitionLiveState=cache(async(game:GameId)=>{
  if(process.env.ESPORTS_AUTOMATION_ENABLED!=='true')return {feeds:[] as PublishedCompetition[],managedIds:[] as string[],publication:''};
  const now = new Date().toISOString();
  const state=await withAutomationStore(store=>({feeds:store.publishedFeeds(game,now,competitionLivePublication) as PublishedCompetition[],records:store.published(true,game),publication:store.publicationSignature(game)}));
  const shared = await localPilotPublications(game, false, true);
  const feeds=await manualMedia(state.feeds.filter(record => !shared.ids.has(record.id) && !isEsportsEventAlias(game, record.id)));
  const sharedFeeds=shared.records.filter(record=>record.published.lifecycle?.feedVisible)
    .map(record=>({...record,published:competitionLivePublication(record.published, now)}));
  const signature=shared.records.map(record=>record.id+':'+record.publishedAt).join('|');
  return {feeds:[...sharedFeeds,...feeds],managedIds:[...new Set([...state.records.map(r=>r.id),...shared.ids])],publication:signature ? state.publication+'|'+signature : state.publication};
});
export const competitionRecordWithMedia=cache(async(id:string,game:string)=>{
  const record=await publishedCompetition(id,game);return record?(await manualMedia([record]))[0]??null:null;
});
