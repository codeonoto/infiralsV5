"use client";

import { EsportsEmptyState } from "./esports-empty-state";

import Link from "next/link";
import {useState} from "react";
import {ArrowUpRightIcon, TrophyIcon} from "@phosphor-icons/react";
import {eventPodiumRows} from "@/lib/esports/event-podium";
import {eventLogoArtwork} from "@/lib/esports/event-logo";
import {EventLogo} from "./event-logo";
import {formatEsportsDate} from "@/lib/esports/date-time";
import {esportsHref} from "@/lib/esports/section-navigation";
import {competitionSchedule} from "@/lib/esports/competition-schedule";
import type { CompletedEsportsEvent,GameId,PubgmOfficialFeed,ScheduledEsportsEvent } from "@/lib/esports/types";
import { CompletedEventList,ScheduledEventList } from "./completed-event-list";
import { EsportsFrameDivider } from "./esports-section-frame";
import { PubgmOfficialFeedCard } from "./pubgm-official-feed";
import { useOfficialMatchState } from "./use-official-match-state";
import live from "./bgmi-live-feed.module.css";
import {CompetitionLiveFeed} from './competition-live-feed';
import {EsportsContentSkeleton} from './esports-content-skeleton';
import {EsportsSelect} from "./esports-select";
import viewer from './competition-viewer-controls.module.css';

import type {PublishedCompetition} from '@/lib/esports/competition';
import {competitionEventHref,competitionListingRecords} from '@/lib/esports/competition-listing';
import type { EsportsViewerLocation } from "@/lib/esports/viewer-location";

type Props={competitions?:PublishedCompetition[];game:GameId;events:CompletedEsportsEvent[];scheduledEvents:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed;feedTarget?:EsportsViewerLocation};

export function EsportsLiveDashboard({game,events,scheduledEvents,initial,competitions=[],feedTarget}:Props) {
  const {visibleFeeds,competitionFeeds,now,loading,refreshError}=useOfficialMatchState(game,initial);
  const [selectedFeedId, setSelectedFeedId] = useState(feedTarget?.event);
  const feedPriority = (record: PublishedCompetition) =>
    record.published.lifecycle?.matchLive ? 2
      : (record.published.lifecycle?.phase ?? record.published.status) === "completed" ? 0 : 1;
  const rankedFeeds = [...competitionFeeds].sort((left, right) =>
    feedPriority(right) - feedPriority(left)
    || right.checkedAt.localeCompare(left.checkedAt));
  const featuredFeed = rankedFeeds.find(record => record.id === selectedFeedId) ?? rankedFeeds[0];
  const hasLiveFeed = Boolean(featuredFeed) || visibleFeeds.length > 0;
  const activeIds = new Set([...rankedFeeds.map(record => record.id), ...visibleFeeds.map(feed => feed.checkpoint?.id)]);
  const otherSchedules = scheduledEvents.filter(event => event.game === game && !activeIds.has(event.id));
  const otherCompetitions = competitions.filter(record => record.game === game && !activeIds.has(record.id));
  const upcoming = hasLiveFeed ? undefined : competitionListingRecords(otherCompetitions, game, "upcoming")[0];
  const manualUpcoming = !hasLiveFeed && !upcoming ? otherSchedules.find(event => event.status === "Upcoming") : undefined;
  const spotlight = upcoming ? competitionSchedule(upcoming.published) : manualUpcoming;
  const spotlightHref = spotlight && (upcoming ? competitionEventHref(upcoming) : esportsHref(game, `events/${spotlight.id}`));
  const calendarSchedules = otherSchedules.filter(event => event.id !== spotlight?.id);
  const calendarCompetitions = otherCompetitions.filter(event => event.id !== spotlight?.id);
  const hasCalendar = calendarSchedules.length > 0 || (["ongoing", "upcoming"] as const).some(category =>
    competitionListingRecords(calendarCompetitions, game, category).length > 0);

  const archived=[...events.filter(event=>event.game===game).map(event=>({id:event.id,href:esportsHref(game,`events/${event.slug}`),name:event.name,date:event.datesLabel||formatEsportsDate(event.endsOn),end:event.endsOn,logo:eventLogoArtwork(event),winner:eventPodiumRows(event)[0]})),...competitionListingRecords(competitions,game,"past",events.map(e=>e.id)).map(r=>({id:r.id,href:competitionEventHref(r),name:r.published.name,date:r.published.endsOn?formatEsportsDate(r.published.endsOn):r.published.startsOn?formatEsportsDate(r.published.startsOn):'Dates awaiting confirmation',end:r.published.endsOn??r.published.startsOn??'',logo:{logoSrc:r.published.media?.logoSrc,logoVariants:r.published.media?.logoVariants,logoBackground:'transparent'},winner:undefined}))].sort((a,b)=>b.end.localeCompare(a.end));
  const recent = archived.slice(0, 2);
  const bgmiResults = game === "bgmi"
    ? archived.filter(event => ["bmps-2026", "bgis-2026"].includes(event.id))
    : [];
  return <>
    <div className={hasLiveFeed ? undefined : live.liveRecentGrid}>
      <section aria-label="Live Feed">
        {refreshError && hasLiveFeed && <p role="status" className={viewer.feedNotice}>Could not refresh match status. Showing the last verified updates.</p>}
        {rankedFeeds.length > 1 && featuredFeed && <div className={viewer.feedSwitcher}>
          <EsportsSelect label="Event feed" value={featuredFeed.id} menuAppearance="profile" onValueChange={setSelectedFeedId}
            options={rankedFeeds.map(record => ({ value: record.id, label: record.published.name }))}/>
        </div>}
        {featuredFeed && <CompetitionLiveFeed key={featuredFeed.id} record={featuredFeed} now={now}
          initialTarget={feedTarget && (!feedTarget.event || feedTarget.event === featuredFeed.id) ? feedTarget : undefined}/>}
        {visibleFeeds.map(feed => <PubgmOfficialFeedCard key={feed.checkpoint!.id} feed={feed}/>)}
        {!hasLiveFeed && (loading ? <EsportsContentSkeleton variant="feed" label="Loading live match status"/> : <div className={viewer.feedQuiet}>
          <h1>{refreshError ? "Live status unavailable" : "No live matches right now"}</h1>
          {refreshError && <p>Match status will refresh automatically.</p>}
          {!refreshError && !hasCalendar && !spotlight && <p>The next match schedule is awaiting publication.</p>}
          {spotlight && spotlightHref && <Link className={viewer.feedQuietSpotlight} href={spotlightHref}>
            {spotlight.bannerSrc && <EventLogo src={spotlight.bannerSrc} width={152} height={86}/>}
            <div><span className={viewer.featureLabel}>Upcoming event</span><strong>{spotlight.name}</strong><span>{spotlight.dates}</span></div>
            <ArrowUpRightIcon size={18} aria-hidden="true"/>
          </Link>}
          {!spotlight && hasCalendar && <Link className={viewer.feedEventLink} href={esportsHref(game, "ongoing")}>
            Browse event schedule<ArrowUpRightIcon size={16} aria-hidden="true"/>
          </Link>}
        </div>)}
      </section>
      {!hasLiveFeed && <section className={live.recentEvents} aria-labelledby="recent-events-title">
        <h2 id="recent-events-title">Recent events</h2>
        {recent.length ? <ol>{recent.map(event => <li key={event.id}><Link href={event.href}>
          <span className={live.recentLogo} style={{background:event.logo.logoBackground}}>
            {event.logo.logoSrc ? <EventLogo src={event.logo.logoSrc} variants={event.logo.logoVariants} width={80} height={64}/>
              : <TrophyIcon size={28} aria-hidden="true"/>}
          </span>
          <span className={live.recentInformation}><strong>{event.name}</strong><span>{event.date}</span>
            {event.winner && <small className={live.recentWinner} data-smash-winner={event.winner.champion || undefined}>
              {event.winner.champion ? "Smash winner" : "Winner"} · {event.winner.team.team}
            </small>}
          </span><ArrowUpRightIcon size={20} aria-hidden="true"/>
        </Link></li>)}</ol> : <EsportsEmptyState compact title="No past events yet"/>}
        <Link href={esportsHref(game,"events")} className={live.recentFooter}>View past events<ArrowUpRightIcon size={17} aria-hidden="true"/></Link>
      </section>}
    </div>
    {bgmiResults.length > 0 && (
      <nav className={live.resultShortcuts} aria-label="BGMI tournament results">
        {bgmiResults.map(event => (
          <Link key={event.id} href={event.href}>{event.name} results <ArrowUpRightIcon size={17} aria-hidden="true" /></Link>
        ))}
      </nav>
    )}
    {hasCalendar && <>
      <hr className={live.sectionDivider} />
      <CompletedEventList events={events} scheduledEvents={calendarSchedules} game={game} competitions={calendarCompetitions}
        calendarPosition="before" includePast={false}/>
    </>}
  </>;
}

export function OngoingEventList({game,events,initial,competitions=[],phase=""}:{game:GameId;events:ScheduledEsportsEvent[];initial?:PubgmOfficialFeed;competitions?:PublishedCompetition[];phase?:string}) {
  const {liveEventIds}=useOfficialMatchState(game,initial);
  return <>
    {phase!=="upcoming" && <ScheduledEventList game={game} status="Ongoing" framed competitions={competitions} events={events.map(event=>({...event,isLive:liveEventIds.includes(event.id)}))}/>}
    {!phase && <EsportsFrameDivider />}
    {phase!=="ongoing" && <ScheduledEventList game={game} status="Upcoming" framed competitions={competitions} events={events}/>}</>;
}
