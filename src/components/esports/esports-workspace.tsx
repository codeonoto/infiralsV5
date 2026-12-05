"use client";

import { useContext } from "react";
import dynamic from "next/dynamic";
import type { CompletedEsportsEvent, EsportsView, GameId, PreviewData, ScheduledEsportsEvent } from "@/lib/esports/types";
const BgmiShowdown = dynamic(() => import("./bgmi-showdown").then(module => module.BgmiShowdown));
const ValorantShowdown = dynamic(() => import("./valorant-showdown").then(module => module.ValorantShowdown));
const ScheduledEventDetail = dynamic(() => import("./scheduled-event-detail").then(module => module.ScheduledEventDetail));
import { EsportsLiveDashboard } from "./esports-live-dashboard";
import { EsportsEventDirectory } from "./esports-event-directory";
import { CatalogEventMasthead } from "./competition-event-masthead";
import { EsportsWorkspaceShell, EsportsWorkspaceShellContext } from "./esports-workspace-shell";
import { RankingBoard } from "./ranking-board";
import { EventNews } from "./event-news";
import type { EsportsViewerLocation } from "@/lib/esports/viewer-location";

export function EsportsWorkspace({view,data,completedEvent,scheduledEvent,ongoingEvent,eventTab="overview",initialGame="bgmi",feedTarget}:{view:EsportsView;preview:boolean;data:PreviewData;completedEvent?:CompletedEsportsEvent;scheduledEvent?:ScheduledEsportsEvent;ongoingEvent?:CompletedEsportsEvent;eventTab?:string;initialGame?:GameId;initialContentMode?:"data"|"empty";feedTarget?:EsportsViewerLocation}) {
  const shellGame=useContext(EsportsWorkspaceShellContext);
  const game=completedEvent?.game??scheduledEvent?.game??shellGame??initialGame;
  const inactiveFeed=<EsportsLiveDashboard key={game} game={game} events={data.completedEvents??[]} scheduledEvents={data.scheduledEvents??[]} competitions={data.competitions??[]} initial={data.liveFeeds?.[game]??(game==="pubgm"?data.pubgmFeed:undefined)} feedTarget={feedTarget}/>;
  const content=scheduledEvent
    ? <ScheduledEventDetail event={scheduledEvent} record={ongoingEvent} tab={eventTab} initialFeed={data.liveFeeds?.[game]??data.pubgmFeed}/>
    : completedEvent
      ? <BgmiShowdown key={completedEvent.id} data={completedEvent.checkpoint} view="event" completed eventTab={eventTab}
        eventRecord={completedEvent} masthead={<CatalogEventMasthead event={completedEvent} status="Completed"/>}/>
      : view==="ongoing" || view==="past" ? <EsportsEventDirectory key={`${game}:${view}`} game={game} view={view}
        events={data.completedEvents??[]} competitions={data.competitions??[]} schedule={data.scheduledEvents??[]} initial={data.liveFeeds?.[game]??(game==="pubgm"?data.pubgmFeed:undefined)}/>
      : view==="news" ? <EventNews key={game} entries={data.news?.[game] ?? []} title="News Feed" framed/>
      : view==="rankings" ? <RankingBoard key={game} game={game} boards={data.rankings??[]}/>
      : game==="bgmi"&&data.bgmi ? <BgmiShowdown key={view} data={data.bgmi} view={view==="event"||view==="match"?"live":view}/>
      : game==="valorant"&&data.valorant ? <ValorantShowdown key={view} data={data.valorant} view={view}/>
      : inactiveFeed;
  const allContent=content;
  return shellGame?allContent:<EsportsWorkspaceShell initialGame={game} data={data} fallbackView={view}>{allContent}</EsportsWorkspaceShell>;
}
