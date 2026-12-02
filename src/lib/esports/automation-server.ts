import "server-only";
import { cache } from "react";
import type { AutomationStore } from "./automation-store.mjs";
import type { PublishedCompetition } from "./competition";
import type { GameId } from "./types";
import { esportsGame, esportsHref, isEsportsEventAlias } from "./section-navigation";
import { pubgmWinnerPhotos } from "./event-photos";

export async function withAutomationStore<T>(read: (store: AutomationStore) => T): Promise<T> {
  const { AutomationStore } = await import("./automation-store.mjs");
  const store = new AutomationStore();
  try { return read(store); } finally { store.close(); }
}

// The detail URL stays under /events as an automated competition changes status.
export const publishedOngoingCompetitionPaths = cache(async (): Promise<string[]> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return [];
  const rows = await withAutomationStore(store => store.db.prepare(`
    SELECT id, game FROM events
    WHERE published IS NOT NULL
      AND json_extract(published, '$.supersededBy') IS NULL
      AND coalesce(json_extract(published, '$.lifecycle.phase'), json_extract(published, '$.status')) = 'ongoing'
  `).all() as { id: string; game: string }[]);
  return rows.flatMap(({ id, game }) => {
    const gameId = esportsGame(game);
    return gameId && !isEsportsEventAlias(gameId, id) ? [esportsHref(gameId, `events/${id}`)] : [];
  });
});

// Opt in only after the persistent database and worker have been installed.
export const publishedCompetitions = cache(async (): Promise<PublishedCompetition[]> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return [];
  const records = (await withAutomationStore(store => store.published(true)) as PublishedCompetition[])
    .filter(record => !isEsportsEventAlias(record.game, record.id));
  if (!records.some(r => r.published.legacyId)) return records;
  const deleted = (await (await import("./studio-server")).publicStudioSnapshot(true)).deleted;
  return manualMedia(records.filter(r => !r.published.legacyId || !deleted.includes(r.published.legacyId)));
});

export const publishedCompetition = cache(async (id: string, game: string): Promise<PublishedCompetition | null> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return null;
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
  const state=await withAutomationStore(store=>({feeds:store.publishedFeeds(game) as PublishedCompetition[],records:store.published(true).filter(r=>r.game===game),publication:store.publicationSignature(game)}));
  const feeds=await manualMedia(state.feeds.filter(record => !isEsportsEventAlias(game, record.id)));
  return {feeds,managedIds:state.records.map(r=>r.id),publication:state.publication};
});
export const competitionRecordWithMedia=cache(async(id:string,game:string)=>{
  const record=await publishedCompetition(id,game);return record?(await manualMedia([record]))[0]??null:null;
});
