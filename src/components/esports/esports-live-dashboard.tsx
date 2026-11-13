"use client";

import Link from "next/link";
import {ArrowUpRightIcon} from "@phosphor-icons/react";
import {eventPodiumRows} from "@/lib/esports/event-podium";
import {eventLogoArtwork} from "@/lib/esports/event-logo";
import {EventLogo} from "./event-logo";
import {formatEsportsDate} from "@/lib/esports/date-time";
import {esportsHref} from "@/lib/esports/section-navigation";
import type { CompletedEsportsEvent,GameId,PubgmOfficialFeed,ScheduledEsportsEvent } from "@/lib/esports/types";
import { CompletedEventList,NoLiveMatches,ScheduledEventList } from "./completed-event-list";
import { PubgmOfficialFeedCard } from "./pubgm-official-feed";
import { useOfficialMatchState } from "./use-official-match-state";
import live from "./bgmi-live-feed.module.css";
import {CompetitionLiveFeed} from './competition-live-feed';

import type {PublishedCompetition} from '@/lib/esports/competition';

type Props={competitions?:PublishedCompetition[];game:GameId;gameName:string;events:CompletedEsportsEvent[];scheduledEvents:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed};

export function EsportsLiveDashboard({game,gameName,events,scheduledEvents,initial,competitions=[]}:Props) {
  const {visibleFeeds,competitionFeeds,now}=useOfficialMatchState(game,initial);

  const recent=[...events.filter(event=>event.game===game).map(event=>({id:event.id,href:esportsHref(game,`events/${event.slug}`),name:event.name,date:event.datesLabel||formatEsportsDate(event.endsOn),end:event.endsOn,logo:eventLogoArtwork(event),winner:eventPodiumRows(event)[0]})),...competitions.filter(r=>r.game===game&&['completed','schedule-ended'].includes(r.published.lifecycle?.phase??'')).map(r=>({id:r.id,href:esportsHref(game,`events/${r.id}`),name:r.published.name,date:r.published.endsOn?formatEsportsDate(r.published.endsOn):'Final date awaiting confirmation',end:r.published.endsOn??'',logo:{logoSrc:r.published.media?.logoSrc??'/assets/brand/infirals-logo.png',logoVariants:r.published.media?.logoVariants,logoBackground:'transparent'},winner:undefined}))].sort((a,b)=>b.end.localeCompare(a.end)).slice(0,2);
  return <>
    <div className={live.liveRecentGrid}><section aria-label="Live matches">{competitionFeeds.map(r=><CompetitionLiveFeed key={r.id} record={r} now={now}/>)}{visibleFeeds.map(f=><PubgmOfficialFeedCard key={f.checkpoint!.id} feed={f}/>)}{!visibleFeeds.length&&!competitionFeeds.length&&<NoLiveMatches gameName={gameName}/>}</section><section className={live.recentEvents} aria-labelledby="recent-events-title"><h2 id="recent-events-title">Recent events</h2>{recent.length?<ol>{recent.map(event=>{const logo=event.logo;const winner=event.winner;return <li key={event.id}><Link href={event.href}><span className={live.recentLogo} style={{background:logo.logoBackground}}><EventLogo src={logo.logoSrc} variants={logo.logoVariants} width={80} height={64} /></span><span className={live.recentInformation}><strong>{event.name}</strong><span>{event.date}</span>{winner&&<small className={live.recentWinner} data-smash-winner={winner.champion||undefined}>{winner.champion?"Smash winner":"Winner"} · {winner.team.team}</small>}</span><ArrowUpRightIcon size={20} aria-hidden="true" /></Link></li>;})}</ol>:<p>No completed events yet.</p>}<Link href={esportsHref(game,"events")} className={live.recentFooter}>View past events<ArrowUpRightIcon size={17} aria-hidden="true" /></Link></section></div>
    <hr className={live.sectionDivider} />
    <CompletedEventList events={events} scheduledEvents={scheduledEvents} game={game} calendarPosition="before" includePast={!visibleFeeds.length&&!competitionFeeds.length} />
  </>;
}

export function OngoingEventList({game,events,initial}:{game:GameId;events:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed}) {
  const {liveEventIds}=useOfficialMatchState(game,initial);
  return <><ScheduledEventList game={game} status="Ongoing" events={events.map(event=>({...event,isLive:liveEventIds.includes(event.id)}))} /><hr className={live.sectionDivider}/><ScheduledEventList game={game} status="Upcoming" events={events}/></>;
}
