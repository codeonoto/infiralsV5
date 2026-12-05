import { formatEsportsDate } from "@/lib/esports/date-time";
import { EsportsEmptyState } from "./esports-empty-state";
import Link from "next/link";
import { EsportsImageCredit } from "./esports-image-credit";
import { ffmaxWinnerPhotos, pubgmWinnerPhotos } from "@/lib/esports/event-photos";
import {eventPodiumRows} from "@/lib/esports/event-podium";
import { EventCardPodium } from "./event-card-podium";
import {EventLogo} from "./event-logo";
import { ArrowLeftIcon, BroadcastIcon, BuildingsIcon, CalendarBlankIcon, CrosshairIcon, CrownIcon, FlagCheckeredIcon, MapPinIcon, TreeStructureIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { TrophyImage as TrophyIcon } from "./trophy-image";
import { individualAwardSummary } from "./completed-event-results";
import { PrizeCurrencyToggle, usePrizeCurrency } from "./prize-currency";
import type { CompletedEsportsEvent, GameId, ScheduledEsportsEvent } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import { EventCustomTags } from "./event-custom-tags";
import { EventStatusBadge } from "./event-status-badge";
import s from "./completed-event-list.module.css";
import live from "./bgmi-live-feed.module.css";
import { ScheduledEventCard } from "./scheduled-event-card";
import type { PublishedCompetition } from "@/lib/esports/competition";
import { competitionListingRecords } from "@/lib/esports/competition-listing";
import { CompetitionEventCard } from "./competition-event-card";
import { EventCardFrame } from "./event-card-frame";

const formatDate = (value: string) => formatEsportsDate(new Date(`${value}T00:00:00Z`));

const winnerArtwork=(event:CompletedEsportsEvent)=>event.game==="pubgm"?pubgmWinnerPhotos[event.id]:event.game==="ffmax"?ffmaxWinnerPhotos[event.id]:undefined;
function verifiedManualArtwork(event:CompletedEsportsEvent):CompletedEsportsEvent {
  const artwork=!event.status?winnerArtwork(event):undefined;
  if(!artwork)return event;
  const winner=eventPodiumRows(event)[0]?.team.team?.trim().toLowerCase();
  if(winner!==artwork.winner)return {...event,bannerSrc:"",cardBannerSrc:undefined,bannerCredit:undefined,bannerKind:"logo"};
  return {...event,bannerSrc:artwork.src,cardBannerSrc:undefined,bannerKind:"photo",bannerPosition:"center",bannerCredit:artwork.credit,bannerAlt:`${event.name} champion ${eventPodiumRows(event)[0].team.team}`};
}

export function EmptyEsportsSection({kind,primaryHeading=false}:{kind:"rankings"|"news";primaryHeading?:boolean}) {
  const ranking=kind==="rankings",id=`${kind}-title`;
  const Heading=primaryHeading?"h1":"h2";
  return <section className={s.archive} aria-labelledby={id}><header className={s.heading}><Heading id={id}>{ranking?"Rankings":"News"}</Heading><div className={s.archiveControls}><span>{ranking?"0 teams":"0 posts"}</span></div></header><EsportsEmptyState title={ranking?"Rankings pending":"No news yet"}/></section>;
}

export function NoLiveMatches({ gameName, unavailable }: { gameName: string; unavailable?: boolean }) {
  return <section className={s.noLive} aria-labelledby="no-live-title">
    <BroadcastIcon size={34} aria-hidden="true"/>
    <h1 id="no-live-title">{unavailable ? "Live status unavailable" : "No live matches to show"}</h1>
    <p>{unavailable ? "The feed will retry automatically. Event listings are still available below." : `Browse published ${gameName} events and results below.`}</p>
  </section>;
}

function EventTags({ event, centered = false, status }: { event: CompletedEsportsEvent; centered?: boolean; status?:"Upcoming"|"Ongoing"|"Completed" }) {
  const organizers=event.archive?.organizers??event.organizers??[];
  return <div className={`${s.tags} ${centered ? s.centeredTags : ""}`} aria-label="Event tags">
    <div className={s.tagGroup}>
      <EventStatusBadge status={status??event.status??"Completed"} badge={event.statusBadge}/>
      {event.listingTags?.map(tag=><span key={tag.kind+tag.label} data-tag={tag.kind}>{tag.kind === "tier" && <CrownIcon size={13} aria-hidden="true" />}{tag.label}</span>)}
      <EventCustomTags tags={event.customTags}/>
    </div>
    {organizers.length>0&&<><i className={s.tagsDivider} aria-hidden="true" /><div className={s.organizerBox}>
      {!centered && <i className={s.organizerIcon} aria-hidden="true"><BuildingsIcon size={17} weight="duotone" /></i>}
      <span>Organised by</span><strong>{organizers.join(" · ")}</strong>
    </div></>}
  </div>;
}

export function ScheduledEventList({events,game,status,competitions=[],framed=false}:{events:ScheduledEsportsEvent[];game:GameId;status:"Ongoing"|"Upcoming";competitions?:PublishedCompetition[];framed?:boolean}) {
  const records=events.filter(event=>event.game===game&&event.status===status);
  const automated=competitionListingRecords(competitions,game,status==="Ongoing"?"ongoing":"upcoming",records.map(e=>e.id)),count=records.length+automated.length;
  const id=status==="Ongoing"?"ongoing-events-title":"upcoming-events-title";
  return <section className={s.archive} data-framed={framed || undefined} data-scheduled-list aria-labelledby={id}><header className={s.heading}><h2 id={id}>{framed ? status : `${status} events`}</h2><div className={s.archiveControls}><span>{count} {count===1?"event":"events"}</span></div></header>{count?<div className={s.cards}>{records.map(event=><ScheduledEventCard key={event.id} event={event} />)}{automated.map(record=><CompetitionEventCard key={record.id} record={record}/>)}</div>:<EsportsEmptyState title={`No ${status.toLowerCase()} events`} description="No events are listed for this game."/>}</section>;
}

export function CompletedEventList({ events, game, scheduledEvents = [], calendarPosition = "after", includePast = true, competitions = [], framed = false }: { events: CompletedEsportsEvent[]; game: GameId; scheduledEvents?: ScheduledEsportsEvent[]; calendarPosition?: "before" | "after"; includePast?:boolean; competitions?:PublishedCompetition[]; framed?:boolean }) {
  const records = events.filter(event => event.game === game).map(verifiedManualArtwork).sort((a,b) => b.endsOn.localeCompare(a.endsOn));
  const automated=competitionListingRecords(competitions,game,"past",records.map(e=>e.id)),count=records.length+automated.length;
  const ongoing = scheduledEvents.filter(event=>event.game===game&&event.status==="Ongoing");
  const upcoming = scheduledEvents.filter(event=>event.game===game&&event.status==="Upcoming");
  const ongoingCount=ongoing.length+competitionListingRecords(competitions,game,"ongoing",ongoing.map(e=>e.id)).length,upcomingCount=upcoming.length+competitionListingRecords(competitions,game,"upcoming",upcoming.map(e=>e.id)).length;
  const calendarSection=(status:"Ongoing"|"Upcoming")=><ScheduledEventList events={scheduledEvents} game={game} status={status} competitions={competitions} />;
  const past = <section className={s.archive} data-framed={framed || undefined} aria-labelledby="completed-events-title"><header className={s.heading}><h2 id="completed-events-title">{framed ? "Event archive" : "Past events"}</h2><div className={s.archiveControls}><span>{count} {count === 1 ? "event" : "events"}</span></div></header>{count ? <div className={s.cards}>{records.map(event => {
      const banner = event.cardBannerSrc || event.bannerSrc;
      const src = banner || event.logoSrc;
      const organizer = (event.archive?.organizers ?? event.organizers)?.join(" · ");
      const prizePool = event.prizeCurrency && event.prizePoolInr
        ? `${event.prizeCurrency} ${event.prizePoolInr}` : event.prizePool;
      return <EventCardFrame key={event.id} id={event.id} game={event.game} name={event.name}
        href={esportsHref(event.game,`events/${event.slug}`)}
        dates={event.datesLabel ?? `${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`}
        organizer={organizer} venue={event.checkpoint.venue} teams={event.checkpoint.teams.length} teamLabel="Finalists"
        prize={event.prizePool} prizeData={{prizePool}}
        tags={<div className={s.cardTags}><EventStatusBadge status={event.status ?? "Completed"} badge={event.statusBadge}/>
          {event.listingTags?.filter(tag => tag.kind !== "game").map(tag => <span key={tag.kind+tag.label} data-tag={tag.kind}>
            {tag.kind === "tier" && <CrownIcon size={13} aria-hidden="true"/>}{tag.label}</span>)}
          <EventCustomTags tags={event.customTags}/></div>}
        artwork={src ? {src,kind:banner ? event.bannerKind ?? "photo" : "logo",
          variants:banner ? undefined : event.logoVariants,background:banner ? event.cardBannerBackground ?? event.bannerBackground : event.logoBackground,
          credit:banner && event.bannerKind !== "logo" ? event.bannerCredit : undefined,
          creditSource:banner === winnerArtwork(event)?.src ? winnerArtwork(event)?.source : undefined,alt:event.bannerAlt} : undefined}>
        <EventCardPodium rows={eventPodiumRows(event).slice(0,3).map(({team,rank,champion}) => ({
          teamId:team.id,name:team.team,rank,points:team.points,logoSrc:team.logoSrc,
          logoBackground:team.logoBackground,smashWinner:champion,
        }))}/>
      </EventCardFrame>;
    })}{automated.map(record=><CompetitionEventCard key={record.id} record={record}/>)}</div> : <EsportsEmptyState title="No past events" description="No completed events have been published for this game."/>}</section>;
  return calendarPosition==="before" ? <>{ongoingCount>0&&calendarSection("Ongoing")}{upcomingCount>0&&<>{ongoingCount>0&&<hr className={live.sectionDivider} />}{calendarSection("Upcoming")}</>}{includePast&&<>{(ongoingCount>0||upcomingCount>0)&&<hr className={live.sectionDivider} />}{past}</>}</> : <>{past}{ongoingCount>0&&<><hr className={live.sectionDivider} />{calendarSection("Ongoing")}</>}{upcomingCount>0&&<><hr className={live.sectionDivider} />{calendarSection("Upcoming")}</>}</>;
}

export function CompletedEventBanner({ event, status, preview }: { event: CompletedEsportsEvent; status?:"Upcoming"|"Ongoing"|"Completed"; preview?:boolean }) {
  const {formatPrize}=usePrizeCurrency();
  const metrics = [
    ...(event.archive && event.id !== "bgis-2026" ? [{ label:event.game==="ffmax"?"Archived teams":"Participating teams", value:event.plannedCounts?.teams??event.archive.teams.length, icon:UsersThreeIcon }] : []),
    { label:event.plannedCounts?.finalists?"Finalists":event.status?"Current-stage teams":"Finalists", value:event.plannedCounts?.finalists??event.checkpoint.teams.length, icon:FlagCheckeredIcon },
    ...(event.archive ? [{ label:"Stages", value:event.plannedCounts?.stages??event.archive.stages.length, icon:TreeStructureIcon }] : []),
    { label:event.plannedCounts?.matches?"Matches":event.game === "pubgm" || event.game === "ffmax" ? "Archived scorecards" : "Matches", value:event.plannedCounts?.matches??event.archive?.matches.length ?? event.checkpoint.completedMatches, icon:CrosshairIcon },
  ];
  return <div className={s.detailBanner}>
    {!preview&&<Link className={s.back} href={esportsHref(event.game,event.status?"ongoing":"events")}><ArrowLeftIcon size={17} aria-hidden="true" />{event.status?"Events":"Past events"}</Link>}
    <div className={s.detailArtwork} data-contain={!!event.bannerSrc&&winnerArtwork(event)?.fit==="contain"||undefined} data-image-kind={event.bannerKind} data-composed={Boolean(event.cardBannerSrc)||undefined} style={{background:event.bannerSrc?event.bannerBackground:event.logoBackground}}>{event.bannerSrc||event.logoSrc?<EventLogo variants={event.bannerSrc?undefined:event.logoVariants} src={(event.bannerSrc||event.logoSrc)!} alt={event.bannerAlt ?? event.name} style={{objectPosition:event.bannerPosition}} width={1600} height={900} sizes="100vw" eager />:<strong className={s.eventArtworkFallback}>{event.name}</strong>}{event.bannerSrc&&event.bannerKind!=="logo"&&event.bannerCredit&&(winnerArtwork(event)&&event.bannerSrc===winnerArtwork(event)?.src?<EsportsImageCredit credit={event.bannerCredit} source={winnerArtwork(event)!.source} />:<EsportsImageCredit credit={event.bannerCredit} />)}</div>
    <div className={s.eventMeta}>
      <div className={s.eventMetaGrid}>
        <div className={s.metaInformation}>
          <dl className={s.eventFacts}>
            <div><dt><CalendarBlankIcon size={16} aria-hidden="true" />Event dates</dt><dd>{event.datesLabel??`${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`}</dd></div>
            <div><dt><MapPinIcon size={16} aria-hidden="true" />Venue</dt><dd>{event.checkpoint.venue}</dd></div>
          </dl>
          <dl className={s.tournamentSummary} data-count={metrics.length} aria-label="Tournament numbers">{metrics.map(metric => { const MetricIcon=metric.icon; return <div key={metric.label}><dt><MetricIcon size={15} aria-hidden="true" />{metric.label}</dt><dd>{metric.value}</dd></div>; })}</dl>
        </div>
        <section className={s.prizeMeta} aria-label="Event prize pool">
          <p className={s.prizeLabel}><TrophyIcon size={21} aria-hidden="true" />Total prize pool</p>
          <strong className={s.prizeValue}>{formatPrize(event.prizePoolInr,event.prizeCurrency)}</strong>
          {event.prizeCurrency && event.prizeCurrency !== "INR" && <PrizeCurrencyToggle />}
          {!event.status&&<dl className={s.prizeSplit}><div><dt>Teams</dt><dd>{formatPrize(event.teamPrizePoolInr,event.prizeCurrency)}</dd></div><div><dt>Individual awards</dt><dd>{individualAwardSummary(event,formatPrize)}</dd></div></dl>}
        </section>
      </div>
      <EventTags event={event} centered status={status}/>
    </div>
  </div>;
}
