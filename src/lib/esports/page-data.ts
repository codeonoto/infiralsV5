import "server-only";
import { cache } from "react";
import { publishedCompetitions } from "./automation-server";
import {esportsRouteData} from "./page-projection";
import type { GameId,EsportsView, PreviewData } from "./types";
import { combineStudioFeeds } from "./studio-live-feed";

const loadEsportsPageData=cache(async (designPreview:boolean):Promise<{preview:boolean;data:PreviewData}>=>{
  if (designPreview && (process.env.NODE_ENV === "development"||process.env.ESPORTS_STUDIO_ENABLED==="true")) {
    const { completedCatalogEvents,catalogScheduledEvents } = await import("./catalog-server");
    const { studioPublicState,publicStudioSnapshot } = await import("./studio-server");
    const { newsroomPublicState }=await import("./newsroom-server");
    const [completedEvents,schedule,published,newsState,deleted]=await Promise.all([completedCatalogEvents(),catalogScheduledEvents(),studioPublicState(),newsroomPublicState(),publicStudioSnapshot().then(snapshot=>snapshot.deleted)]);
    const news=newsState.news,managedNewsIds=new Set(newsState.managedIds),deletedIds=new Set(deleted);
    const ids=new Set(published.map(r=>r.id));
    const liveFeeds=Object.fromEntries(["bgmi","pubgm","ffmax"].map(game=>[game,combineStudioFeeds(published.filter(r=>r.event.game===game))]));
    return { preview: true, data: {
      competitions: (await publishedCompetitions()).filter(r=>!completedEvents.some(e=>e.game===r.game&&e.name.toLowerCase()===r.published?.name.toLowerCase())&&!schedule.some(e=>e.game===r.game&&e.name.toLowerCase()===r.published?.name.toLowerCase())),
      rankings:(await publicStudioSnapshot()).rankings,
      standings:[],
      valorant: undefined,
      events: [],
      archive: [],
      completedEvents: [...completedEvents.filter(e=>!ids.has(e.id)),...published.filter(r=>r.document.status==="completed").map(r=>r.event)].map(event=>({...event,organizers:event.archive?.organizers,archive:undefined,news:undefined})),
      scheduledEvents: [...schedule.filter(e=>!ids.has(e.id)&&!deletedIds.has(e.id)),...published.filter(r=>r.document.status!=="completed").map(r=>r.scheduled)],
      news:Object.fromEntries(["bgmi","pubgm","ffmax","codm","valorant","cs2","pubg"].map(game=>[game,[...new Map([...completedEvents.filter(event=>event.game===game).flatMap(event=>(event.news??[]).filter(entry=>!managedNewsIds.has(entry.id)).map(entry=>({...entry,eventId:event.id,eventName:event.name}))),...news.filter(post=>post.game===game).map(post=>({...post.entry,eventName:completedEvents.find(event=>event.id===post.eventId)?.name??published.find(record=>record.id===post.eventId)?.event.name}))].map(entry=>[entry.id,entry])).values()]])),
      liveFeeds,
      pubgmFeed: liveFeeds.pubgm,
    } };
  }
  return { preview: false, data: { events: [], standings: [], archive: [] } };
});

export async function esportsPageData({designPreview=false,game,view="live"}:{designPreview?:boolean;game?:GameId;view?:EsportsView}={}) {
  const result=await loadEsportsPageData(designPreview);return game?{...result,data:esportsRouteData(result.data,game,view)}:result;
}
