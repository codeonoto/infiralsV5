"use client";

import Link from 'next/link';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import type { PublishedCompetition } from '@/lib/esports/competition';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { esportsHref } from '@/lib/esports/section-navigation';
import { EventLogo } from './event-logo';
import { CompetitionTags, competitionDates } from './competition-presentation';
import {competitionPrizeLabel} from '@/lib/esports/competition-listing';
import s from './completed-event-list.module.css';

export function CompetitionEventCard({ record }: { record: PublishedCompetition }) {
  const event = record.published, artwork = eventLogoArtwork({ game: event.game, id: event.id, ...event.media });
  return <Link className={s.eventCard} href={esportsHref(event.game, `events/${event.id}`)}>
    <div className={s.banner} data-image-kind={event.media?.bannerSrc ? 'photo' : 'logo'} style={{ background: artwork.logoBackground }}><EventLogo src={event.media?.bannerSrc ?? artwork.logoSrc} variants={event.media?.bannerSrc ? undefined : artwork.logoVariants} alt="" width={800} height={450}/></div>
    <CompetitionTags event={event} checkedAt={record.checkedAt}/>
    <div className={s.cardHeading}><div><h3>{event.name}</h3><p>{competitionDates(event)}</p></div><ArrowUpRightIcon size={22} aria-hidden="true"/></div>
    <dl className={s.facts}><div><dt>Venue</dt><dd>{event.venue ?? 'To be confirmed'}</dd></div><div><dt>Participating teams</dt><dd>{event.teams?.length ? `${event.teams.length} teams` : 'To be confirmed'}</dd></div><div><dt>Prize pool</dt><dd>{competitionPrizeLabel(event.prizePool)}</dd></div></dl>
    <span className={s.cardFooter}>View event<ArrowUpRightIcon size={17} aria-hidden="true"/></span>
  </Link>;
}
