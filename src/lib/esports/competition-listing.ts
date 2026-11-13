import type { Competition, PublishedCompetition } from './competition';
import type { GameId } from './types';

export type CompetitionListingCategory = 'past' | 'ongoing' | 'upcoming';

export function competitionListingCategory(record: PublishedCompetition): CompetitionListingCategory {
  const event = record.published, phase = event.lifecycle?.phase ?? event.status;
  if (['completed', 'cancelled', 'schedule-ended'].includes(phase)) return 'past';
  if (phase === 'ongoing') return 'ongoing';
  // A past start date does not confirm completion when the source omits an end date.
  // Keep that historical record available without labelling it a completed result.
  if (event.lifecycle?.sourceState !== 'upcoming' && (event.endsOn ?? event.startsOn ?? '') && (event.endsOn ?? event.startsOn)! < record.checkedAt.slice(0, 10)) return 'past';
  return 'upcoming';
}

export function competitionListingRecords(records: PublishedCompetition[], game: GameId, category: CompetitionListingCategory, existingIds: string[] = []): PublishedCompetition[] {
  const seen = new Set(existingIds);
  return records.filter(record => {
    if (!record.published || record.game !== game || record.published.supersededBy || seen.has(record.id) || competitionListingCategory(record) !== category) return false;
    seen.add(record.id); return true;
  }).sort((a, b) => category === 'upcoming' ? (a.published.startsOn ?? '9999').localeCompare(b.published.startsOn ?? '9999') : (b.published.endsOn ?? b.published.startsOn ?? '').localeCompare(a.published.endsOn ?? a.published.startsOn ?? ''));
}

export function competitionListingStatus(event: Competition): string {
  const phase = event.lifecycle?.phase ?? event.status;
  if (phase === 'completed' || phase === 'cancelled') return phase === 'completed' ? 'Completed' : 'Cancelled';
  if (phase === 'ongoing') return 'Ongoing';
  if (phase === 'schedule-ended') return 'Event ended · final results pending';
  return event.coverage === 'calendar' ? 'Calendar record' : 'Source details available';
}
