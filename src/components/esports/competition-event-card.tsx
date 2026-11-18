"use client";

import Link from 'next/link';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import type { PublishedCompetition } from '@/lib/esports/competition';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { esportsHref } from '@/lib/esports/section-navigation';
import { competitionSchedule } from '@/lib/esports/competition-schedule';
import { EsportsImageCredit } from './esports-image-credit';
import { EventLogo } from './event-logo';
import { CompetitionChampionArtwork } from './competition-champion-artwork';
import { CompetitionTags, competitionDates } from './competition-presentation';
import {competitionPrizeLabel} from '@/lib/esports/competition-listing';
import s from './completed-event-list.module.css';

export function CompetitionEventCard({ record }: { record: PublishedCompetition }) {
  const event = record.published, artwork = eventLogoArtwork({ game: event.game, id: event.id, ...event.media });
  const card = competitionSchedule(event);
  return <Link prefetch={false} className={s.eventCard} href={esportsHref(event.game, `events/${event.id}`)}>
    <div className={s.banner} data-image-kind={card.championArtwork ? "result" : card.bannerKind ?? "logo"} data-contain={card.bannerFit === "contain" || undefined} style={{ background: card.bannerBackground ?? artwork.logoBackground }}>
      {card.championArtwork ? <CompetitionChampionArtwork eventName={event.name} result={card.championArtwork} />
        : <EventLogo src={card.bannerSrc ?? card.logoSrc ?? artwork.logoSrc} variants={card.bannerSrc ? undefined : artwork.logoVariants} alt="" width={800} height={450} sizes="(max-width: 680px) 94vw, 48vw" />}
      {card.bannerSrc && card.bannerCredit && <EsportsImageCredit credit={card.bannerCredit} />}
    </div>
    <CompetitionTags event={event} checkedAt={record.checkedAt}/>
    <div className={s.cardHeading}><div><h3>{event.name}</h3><p>{competitionDates(event)}</p></div><ArrowUpRightIcon size={22} aria-hidden="true"/></div>
    <dl className={s.facts}><div><dt>Venue</dt><dd>{event.venue ?? 'To be confirmed'}</dd></div><div><dt>Participating teams</dt><dd>{event.teams?.length ? `${event.teams.length} teams` : 'To be confirmed'}</dd></div><div><dt>Prize pool</dt><dd>{competitionPrizeLabel(event.prizePool)}</dd></div></dl>
    <span className={s.cardFooter}>View event<ArrowUpRightIcon size={17} aria-hidden="true"/></span>
  </Link>;
}
