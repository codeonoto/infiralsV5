import Link from 'next/link';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import type { PublishedCompetition } from '@/lib/esports/competition';
import { competitionListingStatus } from '@/lib/esports/competition-listing';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { esportsHref } from '@/lib/esports/section-navigation';
import { EventLogo } from './event-logo';
import s from './completed-event-list.module.css';

export function CompetitionEventCard({ record }: { record: PublishedCompetition }) {
  const event = record.published, artwork = eventLogoArtwork({ game: event.game, id: event.id, ...event.media });
  return <Link className={s.eventCard} href={esportsHref(event.game, `events/${event.id}`)}>
    <div className={s.banner} data-image-kind={event.media?.bannerSrc ? 'photo' : 'logo'} style={{ background: artwork.logoBackground }}><EventLogo src={event.media?.bannerSrc ?? artwork.logoSrc} variants={event.media?.bannerSrc ? undefined : artwork.logoVariants} alt="" width={800} height={450}/></div>
    <div className={s.tags}><span data-tag="game">{competitionListingStatus(event)}</span><span data-tag="series">{event.coverage === 'calendar' ? 'Schedule available' : event.coverage === 'complete' ? 'Full event coverage' : 'Partial event data'}</span></div>
    <div className={s.cardHeading}><div><h3>{event.name}</h3><p>{event.startsOn ?? 'Dates awaiting confirmation'}{event.endsOn ? ` to ${event.endsOn}` : ''}</p></div><ArrowUpRightIcon size={22} aria-hidden="true"/></div>
    {(event.venue || event.prizePool || event.organizer) && <dl className={s.facts}>{event.venue && <div><dt>Venue</dt><dd>{event.venue}</dd></div>}{event.prizePool && <div><dt>Prize pool</dt><dd>{event.prizePool}</dd></div>}{event.organizer && <div><dt>Organizer</dt><dd>{event.organizer}</dd></div>}</dl>}
    <span className={s.cardFooter}>View event<ArrowUpRightIcon size={17} aria-hidden="true"/></span>
  </Link>;
}
