import { EsportsImageCredit } from "./esports-image-credit";
import Link from "next/link";

import {EventLogo} from "./event-logo";
import { ArrowUpRightIcon, CalendarBlankIcon, CrosshairIcon, CrownIcon, FlagCheckeredIcon, MapPinIcon, TreeStructureIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { ScheduledEsportsEvent } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import { usePrizeCurrency } from "./prize-currency";
import { EventCustomTags } from "./event-custom-tags";
import { TrophyImage as TrophyIcon } from "./trophy-image";
import { EventStatusBadge } from "./event-status-badge";
import { eventArtwork } from "@/lib/esports/event-artwork";
import s from "./completed-event-list.module.css";

export function ScheduledEventCard({event:originalEvent,detail=false,counts,statusNote,teamCountLabel}:{event:Omit<ScheduledEsportsEvent,"status"> & {status:ScheduledEsportsEvent["status"] | "Completed" | "Unverified" | "Cancelled"};detail?:boolean;counts?:{teams?:number;finalists?:number;stages?:number;matches?:number;recorded?:boolean};statusNote?:string;teamCountLabel?:string}) {
  const {formatPrize,showInr}=usePrizeCurrency();
  const fallback = originalEvent.game === "pubgm" && originalEvent.id === "pmgc-2026" || originalEvent.game === "ffmax" && originalEvent.id === "ffws-global-2026" ? eventArtwork[originalEvent.id] : undefined;
  const event = fallback && (originalEvent.game === "pubgm" || !originalEvent.bannerSrc || originalEvent.bannerSrc === "/assets/esports/games/free-fire.webp")
    ? {...originalEvent,bannerSrc:fallback.src,bannerCredit:fallback.credit,bannerKind:"photo" as const,bannerFit:fallback.fit,bannerBackground:"#141414"}
    : originalEvent;
  const artwork=event.bannerSrc||event.logoSrc;
  if(detail) {
    const metrics=[{label:counts?.recorded?"Recorded teams":"Participating teams",value:counts?.teams??event.teamCount,icon:UsersThreeIcon},{label:"Finalists",value:counts?.finalists,icon:FlagCheckeredIcon},{label:counts?.recorded?"Recorded stages":"Stages",value:counts?.stages,icon:TreeStructureIcon},{label:counts?.recorded?"Recorded matches":"Matches",value:counts?.matches,icon:CrosshairIcon}];
    return <div className={s.detailBanner}>
      <div className={s.detailArtwork} data-image-kind={event.bannerSrc?event.bannerKind??"photo":event.bannerKind??"logo"} data-contain={event.bannerFit==="contain"||undefined} data-winner-photo={event.bannerIsWinner||undefined} style={{background:event.bannerSrc?event.bannerBackground:event.logoBackground??"#141414"}}>{artwork?<EventLogo variants={event.bannerSrc?undefined:event.logoVariants} src={artwork} alt={event.bannerIsWinner?`${event.name} winner celebration`:""} width={1600} height={900} sizes="100vw" eager />:<strong className={s.eventArtworkFallback}>{event.name}</strong>}{event.bannerSrc&&event.bannerCredit&&(fallback&&event.bannerSrc===fallback.src?<EsportsImageCredit credit={event.bannerCredit} source={fallback.source} />:<EsportsImageCredit credit={event.bannerCredit} />)}</div>
      <div className={s.eventMeta}><div className={s.eventMetaGrid}><div className={s.metaInformation}><dl className={s.eventFacts}><div><dt><CalendarBlankIcon size={16} aria-hidden="true"/>Event dates</dt><dd>{event.dates}{statusNote&&<span className={s.dateStatusNote}>{statusNote}</span>}</dd></div><div><dt><MapPinIcon size={16} aria-hidden="true"/>Venue</dt><dd>{event.venue}</dd></div></dl><dl className={s.tournamentSummary} data-count="4" aria-label="Tournament numbers">{metrics.map(metric=><div key={metric.label}><dt><metric.icon size={15} aria-hidden="true"/>{metric.label}</dt><dd>{metric.value??"—"}</dd></div>)}</dl></div><section className={s.prizeMeta} aria-label="Event prize pool"><p className={s.prizeLabel}><TrophyIcon size={21} aria-hidden="true"/>Total prize pool</p><strong className={s.prizeValue}>{showInr&&event.prizeCurrency&&event.prizeAmount!==undefined?formatPrize(event.prizeAmount,event.prizeCurrency):event.prizePool}</strong></section></div><div className={`${s.tags} ${s.centeredTags}`}><EventStatusBadge status={event.status} badge={event.statusBadge} live={event.isLive}/>{event.tier&&<span data-tag="tier"><CrownIcon size={13} aria-hidden="true"/>{event.tier}</span>}<EventCustomTags tags={event.customTags}/>{!!event.organizers?.length&&<><i className={s.tagsDivider} aria-hidden="true"/><div className={s.organizerBox}><span>Organised by</span><strong>{event.organizers.join(" · ")}</strong></div></>}</div></div>
    </div>;
  }
  const content=<><div className={s.banner} data-game-fallback={!artwork || undefined} data-image-kind={event.bannerSrc?event.bannerKind??"photo":event.bannerKind??"logo"} data-contain={event.bannerFit==="contain"||undefined} style={{background:event.bannerSrc?event.bannerBackground:event.logoBackground??"#141414"}}>{artwork?<EventLogo variants={event.bannerSrc?undefined:event.logoVariants} src={artwork} alt={event.bannerIsWinner?`${event.name} winner celebration`:`${event.name} artwork`} width={1600} height={900} sizes="(max-width: 700px) 94vw, 48vw" />:<strong className={s.eventArtworkFallback}>{event.name}</strong>}{event.bannerSrc&&event.bannerCredit&&<EsportsImageCredit credit={event.bannerCredit} />}</div>
    <div className={s.tags}><EventStatusBadge status={event.status} badge={event.statusBadge} live={event.isLive}/>{event.tier&&<span data-tag="tier"><CrownIcon size={13} aria-hidden="true" />{event.tier}</span>}<EventCustomTags tags={event.customTags}/>{!!event.organizers?.length&&<><i className={s.tagsDivider} aria-hidden="true" /><div className={s.organizerBox}><span>Organised by</span><strong>{event.organizers.join(" · ")}</strong></div></>}</div>
    <div className={s.cardHeading}><div><h3>{event.name}</h3><p>{event.dates}</p>{statusNote&&<p>{statusNote}</p>}</div>{!detail&&<ArrowUpRightIcon size={22} aria-hidden="true" />}</div>
    <dl className={s.facts}><div><dt>Venue</dt><dd>{event.venue}</dd></div><div><dt>{teamCountLabel??"Participating teams"}</dt><dd>{event.teamCount?`${event.teamCount} teams`:"To be confirmed"}</dd></div><div><dt>Prize pool</dt><dd>{showInr&&event.prizeCurrency&&event.prizeAmount!==undefined?formatPrize(event.prizeAmount,event.prizeCurrency):event.prizePool}</dd></div></dl>
    {!detail&&<span className={s.cardFooter}>View event<ArrowUpRightIcon size={17} aria-hidden="true" /></span>}</>;
  return <Link prefetch={false} id={event.id} className={s.eventCard} href={esportsHref(event.game,`${event.status==="Ongoing"?"ongoing":"events"}/${event.id}`)}>{content}</Link>;
}
