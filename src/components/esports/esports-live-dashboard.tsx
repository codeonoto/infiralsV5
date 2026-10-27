"use client";

import type { CompletedEsportsEvent,GameId,PubgmOfficialFeed,ScheduledEsportsEvent } from "@/lib/esports/types";
import { CompletedEventList,NoLiveMatches,ScheduledEventList } from "./completed-event-list";
import { PubgmOfficialFeedCard } from "./pubgm-official-feed";
import { useOfficialMatchState } from "./use-official-match-state";
import live from "./bgmi-live-feed.module.css";

type Props={game:GameId;gameName:string;events:CompletedEsportsEvent[];scheduledEvents:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed};

export function EsportsLiveDashboard({game,gameName,events,scheduledEvents,initial}:Props) {
  const {visibleFeeds}=useOfficialMatchState(game,initial);

  return <>
    {visibleFeeds.length?visibleFeeds.map(f=><PubgmOfficialFeedCard key={f.checkpoint!.id} feed={f} />):<NoLiveMatches gameName={gameName} />}
    <hr className={live.sectionDivider} />
    <CompletedEventList events={events} scheduledEvents={scheduledEvents} game={game} calendarPosition="before" includePast={!visibleFeeds.length} />
  </>;
}

export function OngoingEventList({game,events,initial}:{game:GameId;events:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed}) {
  const {liveEventIds}=useOfficialMatchState(game,initial);
  return <><ScheduledEventList game={game} status="Ongoing" events={events.map(event=>({...event,isLive:liveEventIds.includes(event.id)}))} /><hr className={live.sectionDivider}/><ScheduledEventList game={game} status="Upcoming" events={events}/></>;
}
