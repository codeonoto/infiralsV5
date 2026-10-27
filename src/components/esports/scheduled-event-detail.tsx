"use client";

import Link from "next/link";
import {useLayoutEffect,useRef} from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent, PubgmOfficialFeed, ScheduledEsportsEvent } from "@/lib/esports/types";

import { useOfficialMatchState } from "./use-official-match-state";
import { esportsHref } from "@/lib/esports/section-navigation";
import { BgmiShowdown } from "./bgmi-showdown";
import { CompletedEventBanner } from "./completed-event-list";
import {officialGameWebsite} from "@/lib/esports/official-sites";
import { UpcomingEventOverview } from "./upcoming-event-overview";
import s from "./completed-event-list.module.css";
import archive from "./event-archive.module.css";
import { EsportsEventNavigation } from "./esports-event-navigation";
import { EventNews } from "./event-news";
import live from "./bgmi-live-feed.module.css";
import { ScheduledEventCard } from "./scheduled-event-card";

export function ScheduledEventDetail({event,record,tab,initialFeed}:{event:ScheduledEsportsEvent;record?:CompletedEsportsEvent;tab:string;initialFeed?:PubgmOfficialFeed}) {
  const root=useRef<HTMLDivElement>(null),title=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{if(record||!title.current)return;const measure=()=>root.current?.style.setProperty("--event-title-height",`${title.current!.getBoundingClientRect().height}px`);measure();const observer=new ResizeObserver(measure);observer.observe(title.current);return()=>observer.disconnect();},[record,event.name]);
  const {liveEventIds}=useOfficialMatchState(event.game,initialFeed);
  if(record)return <>{liveEventIds.includes(event.id)&&<span className={s.liveBadge}>LIVE</span>}<CompletedEventBanner event={record} status={event.status}/><BgmiShowdown key={`${record.id}-${tab}`} data={record.checkpoint} view="event" completed eventTab={tab} eventRecord={record} eventStatus={event.status==="Upcoming"?"upcoming":"ongoing"} /></>;
  return <div ref={root} className={live.page} data-detail="true" data-event-detail-root>
    <Link className={s.back} href={esportsHref(event.game,"events")}><ArrowLeftIcon size={17} aria-hidden="true" />Events</Link>
    <ScheduledEventCard event={event} detail />
    <header data-event-heading ref={title} className={live.heading}><h1>{event.name}</h1></header>
    <EsportsEventNavigation event={{game:event.game,slug:event.id}} activeTab={tab} mode="upcoming"/>
    {tab==="teams"?<section className={archive.panel}><header className={archive.panelHeader}><h2>Teams & rosters</h2></header><p>Participants have not been announced.</p></section>:tab==="news"?<EventNews entries={[]}/>:<>
    <UpcomingEventOverview event={event}/></>}
    <details className={live.sourceRecord}><summary>Sources &amp; event record</summary><div className={live.sourceBody}><a href={officialGameWebsite[event.game]} target="_blank" rel="noreferrer">Official game website</a></div></details>
  </div>;
}
