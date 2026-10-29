import Link from "next/link";

import {EventLogo} from "./event-logo";
import { ArrowUpRightIcon, CrownIcon } from "@phosphor-icons/react";
import type { ScheduledEsportsEvent } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import { usePrizeCurrency } from "./prize-currency";
import { eventDetailSection } from "@/lib/esports/live-status";
import { EventCustomTags } from "./event-custom-tags";
import { EventStatusBadge } from "./event-status-badge";
import s from "./completed-event-list.module.css";

export function ScheduledEventCard({event,detail=false}:{event:ScheduledEsportsEvent;detail?:boolean}) {
  const {formatPrize,showInr}=usePrizeCurrency();
  const content=<><div className={s.banner} data-image-kind={event.bannerSrc?event.bannerKind??"photo":"logo"} style={{background:event.bannerSrc?event.bannerBackground:event.logoBackground}}><EventLogo variants={event.bannerSrc?undefined:event.logoVariants} src={event.bannerSrc||event.logoSrc||`/assets/esports/games/${event.game==="pubgm"?"pubg.webp":event.game==="bgmi"?"bgmi.webp":"free-fire.webp"}`} alt={`${event.name} logo`} width={1600} height={900} unoptimized /></div>
    <div className={s.tags}><EventStatusBadge status={event.status} badge={event.statusBadge} live={event.isLive}/><span data-tag="tier"><CrownIcon size={13} aria-hidden="true" />{event.tier??"S-Tier"}</span><EventCustomTags tags={event.customTags}/>{!!event.organizers?.length&&<><i className={s.tagsDivider} aria-hidden="true" /><div className={s.organizerBox}><span>Organised by</span><strong>{event.organizers.join(" · ")}</strong></div></>}</div>
    <div className={s.cardHeading}><div><h3>{event.name}</h3><p>{event.dates}</p></div>{!detail&&<ArrowUpRightIcon size={22} aria-hidden="true" />}</div>
    <dl className={s.facts}><div><dt>Venue</dt><dd>{event.venue}</dd></div><div><dt>Participating teams</dt><dd>{event.teamCount?`${event.teamCount} teams`:"To be confirmed"}</dd></div><div><dt>Prize pool</dt><dd>{showInr&&event.prizeCurrency&&event.prizeAmount!==undefined?formatPrize(event.prizeAmount,event.prizeCurrency):event.prizePool}</dd></div></dl>
    {!detail&&<span className={s.cardFooter}>View event<ArrowUpRightIcon size={17} aria-hidden="true" /></span>}</>;
  return detail?<article className={s.eventCard}>{content}</article>:<Link id={event.id} className={s.eventCard} href={esportsHref(event.game,eventDetailSection(event))}>{content}</Link>;
}
