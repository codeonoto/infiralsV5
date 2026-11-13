"use client";

import { useContext } from "react";
import { CompetitionList } from "./competition-record";
import { esportsGames, type CompletedEsportsEvent, type EsportsView, type GameId, type PreviewData, type ScheduledEsportsEvent } from "@/lib/esports/types";
import { BgmiShowdown } from "./bgmi-showdown";
import { ValorantShowdown } from "./valorant-showdown";
import { ScheduledEventDetail } from "./scheduled-event-detail";
import { EsportsLiveDashboard, OngoingEventList } from "./esports-live-dashboard";
import { CompletedEventBanner, CompletedEventList, EmptyEsportsSection, NoLiveMatches } from "./completed-event-list";
import { EsportsWorkspaceShell, EsportsWorkspaceShellContext } from "./esports-workspace-shell";
import { RankingBoard } from "./ranking-board";
import { EventNews } from "./event-news";
import liveStyles from "./bgmi-live-feed.module.css";

export function EsportsWorkspace({view,data,completedEvent,scheduledEvent,ongoingEvent,eventTab="overview",initialGame="bgmi"}:{view:EsportsView;preview:boolean;data:PreviewData;completedEvent?:CompletedEsportsEvent;scheduledEvent?:ScheduledEsportsEvent;ongoingEvent?:CompletedEsportsEvent;eventTab?:string;initialGame?:GameId;initialContentMode?:"data"|"empty"}) {
  const shellGame=useContext(EsportsWorkspaceShellContext);
  const game=completedEvent?.game??scheduledEvent?.game??shellGame??initialGame;
  const currentGame=esportsGames.find(item=>item.id===game)!;
  const inactiveFeed=["bgmi","pubgm","ffmax"].includes(game)
    ? <EsportsLiveDashboard key={game} game={game} gameName={currentGame.label} events={data.completedEvents??[]} scheduledEvents={data.scheduledEvents??[]} initial={data.liveFeeds?.[game]??(game==="pubgm"?data.pubgmFeed:undefined)}/>
    : <><NoLiveMatches gameName={currentGame.label}/><hr className={liveStyles.sectionDivider}/><CompletedEventList events={data.completedEvents??[]} scheduledEvents={data.scheduledEvents} game={game}/></>;
  const content=scheduledEvent
    ? <ScheduledEventDetail event={scheduledEvent} record={ongoingEvent} tab={eventTab} initialFeed={data.liveFeeds?.[game]??data.pubgmFeed}/>
    : completedEvent
      ? <><CompletedEventBanner event={completedEvent}/><BgmiShowdown key={`${completedEvent.id}-${eventTab}`} data={completedEvent.checkpoint} view="event" completed eventTab={eventTab} eventRecord={completedEvent}/></>
      : view==="ongoing" ? <OngoingEventList key={game} game={game} events={data.scheduledEvents??[]} initial={data.liveFeeds?.[game]??(game==="pubgm"?data.pubgmFeed:undefined)}/>
      : view==="past" ? <CompletedEventList events={data.completedEvents??[]} scheduledEvents={data.scheduledEvents} game={game}/>
      : view==="lineups" ? <section className={liveStyles.lineupsComingSoon} aria-labelledby="lineups-title"><h1 id="lineups-title">Lineups</h1><p>Coming soon</p></section>
      : view==="news" ? (data.news?.[game]?.length?<EventNews key={game} entries={data.news[game]!} title="News" stickyFilters/>:<EmptyEsportsSection kind="news"/>)
      : view==="rankings" ? <RankingBoard key={game} game={game} boards={data.rankings??[]}/>
      : game==="bgmi"&&data.bgmi ? <BgmiShowdown key={view} data={data.bgmi} view={view==="event"||view==="match"?"live":view}/>
      : game==="valorant"&&data.valorant ? <ValorantShowdown key={view} data={data.valorant} view={view}/>
      : inactiveFeed;
  const allContent=<>{content}{!completedEvent&&!scheduledEvent&&["live","ongoing","past"].includes(view)&&<CompetitionList records={data.competitions??[]} game={game} ongoing={view==="ongoing"}/>}</>;
  return shellGame?allContent:<EsportsWorkspaceShell initialGame={game} data={data} fallbackView={view}>{allContent}</EsportsWorkspaceShell>;
}
