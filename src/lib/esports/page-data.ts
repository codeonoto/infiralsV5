import "server-only";
import { cache } from "react";
import { publishedCompetitions } from "./automation-server";
import {esportsRouteData} from "./page-projection";
import type { GameId,EsportsView, PreviewData } from "./types";
import { archivedSmashEventId, withArchivedSmashFinish } from "./event-podium";
import { combineStudioFeeds } from "./studio-live-feed";
import { localPilotPublications, localPilotRepository } from "./staged-event-server";

const loadEsportsPageData=cache(async (designPreview:boolean,game?:GameId,includePodium=false):Promise<{preview:boolean;data:PreviewData}>=>{
  if (designPreview && (process.env.NODE_ENV === "development"||process.env.ESPORTS_STUDIO_ENABLED==="true")) {
    const { studioPublicState,publicStudioSnapshot } = await import("./studio-server");
    const { newsroomPublicState }=await import("./newsroom-server");
    const [published,newsState,snapshot,automated]=await Promise.all([studioPublicState(true),newsroomPublicState(),publicStudioSnapshot(true),publishedCompetitions(game,includePodium)]);
    const completedEvents=snapshot.catalog.filter(event=>!event.scheduled);
    const schedule=snapshot.catalog.flatMap(event=>event.scheduled?[{...event.scheduled,startsOn:event.startsOn||undefined,endsOn:event.endsOn||undefined}]:[]);
    const news=newsState.news,managedNewsIds=new Set(newsState.managedIds),deletedIds=new Set(snapshot.deleted);
    const ids=new Set(published.map(r=>r.id));
    const previousEvents = new Map([...completedEvents, ...published.map(record => record.event)].map(event => [event.id,event]));
    const competitions=automated.filter(r=>!deletedIds.has(r.id)).map(record => {
      const { published: event } = record;
      const previousId = includePodium ? archivedSmashEventId(event) : undefined;
      return previousId ? {...record,published:withArchivedSmashFinish(event,previousEvents.get(previousId))} : record;
    });
    const automatedIds=new Set([...competitions.map(r=>r.id),...(await localPilotPublications(game,true,false,includePodium)).ids]);
    const liveFeeds=Object.fromEntries(["bgmi","pubgm","ffmax"].map(game=>[game,combineStudioFeeds(published.filter(r=>r.event.game===game&&!automatedIds.has(r.id)))]));
    return { preview: true, data: {
      competitions,
      rankings:snapshot.rankings,
      standings:[],
      valorant: undefined,
      events: [],
      archive: [],
      completedEvents: [...completedEvents.filter(e=>!ids.has(e.id)),...published.filter(r=>r.document.status==="completed").map(r=>r.event)].filter(e=>!automatedIds.has(e.id)).map(event=>({...event,organizers:event.archive?.organizers??event.organizers,archive:includePodium?event.archive:undefined,news:undefined})),
      scheduledEvents: [...schedule.filter(e=>!ids.has(e.id)&&!deletedIds.has(e.id)),...published.filter(r=>r.document.status!=="completed").map(r=>({...r.scheduled,
        startsOn:r.event.startsOn||undefined,endsOn:r.event.endsOn||undefined}))].filter(e=>!automatedIds.has(e.id)),
      news:Object.fromEntries(["bgmi","pubgm","ffmax","codm","valorant","cs2","pubg"].map(game=>[game,[...new Map([...completedEvents.filter(event=>event.game===game).flatMap(event=>(event.news??[]).filter(entry=>!managedNewsIds.has(entry.id)).map(entry=>({...entry,eventId:event.id,eventName:event.name}))),...news.filter(post=>post.game===game).map(post=>({...post.entry,eventName:completedEvents.find(event=>event.id===post.eventId)?.name??published.find(record=>record.id===post.eventId)?.event.name}))].map(entry=>[entry.id,entry])).values()]])),
      liveFeeds,
      pubgmFeed: liveFeeds.pubgm,
    } };
  }
  return { preview: false, data: { events: [], standings: [], archive: [] } };
});

export async function esportsPageData({designPreview=false,game,view="live"}:{designPreview?:boolean;game?:GameId;view?:EsportsView}={}) {
  const result=await loadEsportsPageData(designPreview,game,Boolean(game && (view === "past" || view === "live")));
  if(game&&['live','ongoing','event'].includes(view)&&(process.env.ESPORTS_AUTOMATION_ENABLED==='true'||localPilotRepository())){
    const automation=await(await import('./automation-server')).competitionLiveState(game);
    const initial=result.data.liveFeeds?.[game]??{state:'connected' as const,checkedAt:new Date().toISOString(),message:'Published event data.'};
    return {...result,data:esportsRouteData({...result.data,liveFeeds:{...result.data.liveFeeds,[game]:{...initial,competitionFeeds:automation.feeds,publication:(initial.publication??'')+'|automation:'+automation.publication}}},game,view)};
  }
  return game?{...result,data:esportsRouteData(result.data,game,view)}:result;
}
