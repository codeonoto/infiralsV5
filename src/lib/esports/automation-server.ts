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

// Shared Studio publications remain available when the legacy automation store is disabled or unavailable.
async function readLegacy<T>(read: (store: AutomationStore) => T, empty: T): Promise<T> {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return empty;
  try {
    return await withAutomationStore(read);
  } catch (error) {
    if (!localPilotRepository()) throw error;
    console.error("Unable to read the legacy esports store", error);
    return empty;
  }
}

export const publishedScheduledCompetitionPaths = cache(async (): Promise<string[]> => {
  return (await publishedCompetitions()).filter(({ published }) =>
    !published.supersededBy && ["ongoing", "upcoming"].includes(published.lifecycle?.phase ?? published.status)
  ).map(competitionEventHref);
});

export const publishedCompetitions = cache(async (game?: GameId, includePodium = false): Promise<PublishedCompetition[]> => {
  const shared = await localPilotPublications(game, true, false, includePodium);
  const records = (await readLegacy(store => store.published(true, game, includePodium) as PublishedCompetition[], []))
    .filter(record => !shared.ids.has(record.id) && !isEsportsEventAlias(record.game, record.id));
  return [...shared.records, ...await manualMedia(records)];
});

export const publishedCompetition = cache(async (id: string, game: string): Promise<PublishedCompetition | null> => {
  const gameId = localPilotRepository() && esportsGame(game);
  if (gameId) {
    const resolved = await stagedEvent(esportsHref(gameId, `events/${id}`),false);
    const shared = resolved?.kind === "redirect" ? await stagedEvent(resolved.path,false) : resolved;
    if (shared) return shared.kind === "publication" ? shared.competition : null;
  }
  const record = await readLegacy(store => store.publishedRecord(id, game) as PublishedCompetition | null, null);
  if (record?.published.legacyId && (await (await import("./studio-server")).publicStudioSnapshot(true)).deleted.includes(record.published.legacyId)) return null;
  return record;
});

async function manualMedia(records:PublishedCompetition[]):Promise<PublishedCompetition[]>{
  if(!records.some(r=>r.published.legacyId))return records;
  const snapshot=await(await import('./studio-server')).publicStudioSnapshot(true);
  return records.filter(r=>!snapshot.deleted.includes(r.id)&&!(r.published.legacyId&&snapshot.deleted.includes(r.published.legacyId))).map(r=>{
    const base=snapshot.published.find(p=>p.id===r.id)?.published.event??snapshot.catalog.find(e=>e.id===r.id);
    if(!base)return r;
    const verifiedWinnerArtwork = r.published.status === "completed" && pubgmWinnerPhotos[r.id];
    return {...r,published:{...r.published,media:{logoSrc:base.logoSrc,logoVariants:base.logoVariants,
      ...(!verifiedWinnerArtwork && {bannerSrc:base.bannerSrc,bannerCredit:base.bannerCredit}),
      teamLogos:Object.fromEntries((base.archive?.teams??[]).filter(t=>t.logoSrc).map(t=>[t.id,t.logoSrc!])),...r.published.media}}};
  });
}
export const competitionLiveState=cache(async(game:GameId)=>{
  const now = new Date().toISOString();
  const state=await readLegacy(store=>({feeds:store.publishedFeeds(game,now,competitionLivePublication) as PublishedCompetition[],records:store.published(true,game),publication:store.publicationSignature(game)}),{feeds:[],records:[],publication:''});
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
