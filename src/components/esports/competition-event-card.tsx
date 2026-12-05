"use client";

import { CrownIcon } from '@phosphor-icons/react';
import type { PublishedCompetition } from '@/lib/esports/competition';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { competitionSchedule } from '@/lib/esports/competition-schedule';
import { CompetitionChampionArtwork } from './competition-champion-artwork';
import { EventCardPodium } from './event-card-podium';
import { competitionDates } from './competition-presentation';
import { competitionCardStatus, competitionEventHref, competitionPrizeLabel } from '@/lib/esports/competition-listing';
import { EventCardFrame } from './event-card-frame';
import { EventStatusBadge } from './event-status-badge';
import s from './completed-event-list.module.css';

export function CompetitionEventCard({ record }: { record: PublishedCompetition }) {
  const event = record.published, artwork = eventLogoArtwork({ game: event.game, id: event.id, ...event.media });
  const card = competitionSchedule(event);
  const status = competitionCardStatus(record);
  const banner = event.media?.bannerCardSrc ?? event.media?.bannerSrc ?? card.bannerSrc;
  const logo = event.media?.logoSrc ?? card.logoSrc ?? artwork.logoSrc;
  return <EventCardFrame id={record.id} href={competitionEventHref(record)} game={event.game} name={event.name}
    dates={competitionDates(event)} organizer={event.organizer} venue={event.venue} teams={event.teams?.length || record.teamCount}
    prize={competitionPrizeLabel(event.prizePool)} prizeData={event}
    tags={<div className={s.cardTags}><EventStatusBadge status={status}/>
      {event.tier && <span data-tag="tier"><CrownIcon size={13} aria-hidden="true"/>{event.tier}</span>}</div>}
    artwork={banner ? {src:banner,kind:"photo",credit:event.media?.bannerSrc ? event.media.bannerCredit : card.bannerCredit,
      creditSource:banner === card.bannerSrc ? card.bannerSource : undefined,background:card.bannerBackground}
      : {src:logo,kind:"logo",background:artwork.logoBackground,variants:event.media?.logoVariants ?? artwork.logoVariants}}
    customArtwork={!banner && card.championArtwork ? <CompetitionChampionArtwork eventName={event.name} result={card.championArtwork}/> : undefined}>
    {!!record.cardPodium?.length && <EventCardPodium rows={record.cardPodium}/>}
  </EventCardFrame>;
}
