import type { Competition, PublishedCompetition } from './competition';
import type { GameId } from './types';
import {formatPrize,type PrizeCurrency} from './prize-currency';
import {esportsHref} from './section-navigation';

export function competitionEventHref(record: Pick<PublishedCompetition, 'id' | 'game' | 'canonicalPath'>): string {
  return record.canonicalPath ?? esportsHref(record.game, `events/${record.id}`);
}

export function competitionPayoutLabel(amount: number, currency: string | undefined) {
  if (!currency || !/^[A-Z]{3}$/.test(currency)) return amount.toLocaleString("en-IN");
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", { style: "currency", currency }).format(amount);
}

export type CompetitionListingCategory = 'past' | 'ongoing' | 'upcoming';

export function competitionPrizeLabel(value:string|null):string{
  if(!value)return 'To be confirmed';
  const match=/^(INR|USD|CNY|₹|\$|¥)\s*(\d[\d,]*(?:\.\d+)?)$/i.exec(value.trim());
  if(!match)return value;
  const amount=Number(match[2].replaceAll(',','')),currency=({'₹':'INR','$':'USD','¥':'CNY'} as Record<string,PrizeCurrency>)[match[1]]??match[1].toUpperCase() as PrizeCurrency;
  return Number.isSafeInteger(amount)?formatPrize(amount,currency):value;
}

export function competitionListingCategory(record: Pick<PublishedCompetition, 'published' | 'checkedAt'>): CompetitionListingCategory {
  const event = record.published, phase = event.lifecycle?.phase ?? event.status;
  if (['completed', 'cancelled', 'schedule-ended'].includes(phase)) return 'past';
  if (phase === 'ongoing') return 'ongoing';
  // A past start date does not confirm completion when the source omits an end date.
  // Keep that historical record available without labelling it a completed result.
  if (event.lifecycle?.sourceState !== 'upcoming' && (event.endsOn ?? event.startsOn ?? '') && (event.endsOn ?? event.startsOn)! < record.checkedAt.slice(0, 10)) return 'past';
  return 'upcoming';
}

export function competitionCardStatus(record: PublishedCompetition): string {
  const event = record.published;
  if (event.lifecycle?.phase === "cancelled" || event.status === "cancelled") return "Cancelled";
  if (event.lifecycle?.phase === "completed" || event.status === "completed") return "Completed";
  const category = competitionListingCategory(record);
  return category === "past" ? "Results pending" : category === "ongoing" ? "Ongoing" : "Upcoming";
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
