import { createHash } from 'node:crypto';
import { allowedSource, canonicalSource, gameProfiles, validateCompetition, date, text, integer } from './competition-validation.mjs';
export { allowedSource, canonicalSource, gameProfiles, validateCompetition } from './competition-validation.mjs';

export const defaultAutomationConfig = {
  enabled: false, games: Object.keys(gameProfiles), slots: ['07:00', '17:00', '23:00'], year: 2026,
  autoPublishCalendar: false, autoPublishResults: false, maxSearch: 30, maxFetch: 60, maxModel: 60, maxDirect: 5000, maxUSD: .25,
  minimumStableSeconds: 600, automaticMode: false,
};
export function competitionId(game, name) {
  const normalized = name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return `${game}-${normalized.replace(/[^a-z0-9]+/g, '-').slice(0, 64)}-${createHash('sha256').update(normalized).digest('hex').slice(0, 8)}`;
}
export function emptyCompetition(game, name, startsOn, endsOn = null) {
  return { version: 1, id: competitionId(game, name), game, format: gameProfiles[game].format, name, startsOn, endsOn, year: 2026, fixtures: [], statistics: [], liveUntil: null,
    status: 'unverified', organizer: null, venue: null, prizePool: null, sources: [], evidence: [], teams: [], stages: [], series: [], brMatches: [], standings: [], awards: [], coverage: 'calendar', missing: ['Participants', 'Stages and format', 'Match results', 'Final standings'] };
}
export function validateAutomationConfig(c) {
  if (!c || typeof c.enabled !== 'boolean' || typeof c.autoPublishCalendar !== 'boolean' || c.year !== 2026 || !Array.isArray(c.games) || !c.games.length || new Set(c.games).size !== c.games.length || c.games.some(g => !gameProfiles[g])) throw Error('Choose supported games and the 2026 season.');
  if (!Array.isArray(c.slots) || !c.slots.length || c.slots.length > 6 || new Set(c.slots).size !== c.slots.length || c.slots.some(s => typeof s !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(s))) throw Error('Enter up to six distinct scan times in IST.');
  for (const key of ['maxSearch', 'maxFetch', 'maxModel']) if (!integer(c[key], 1, 500)) throw Error('Daily request limits must be between 1 and 500.');
  if (c.maxDirect !== undefined && !integer(c.maxDirect, 1, 5000) || c.minimumStableSeconds !== undefined && !integer(c.minimumStableSeconds, 60, 86400) || c.autoPublishResults !== undefined && typeof c.autoPublishResults !== 'boolean') throw Error('Choose valid result-check settings and direct-read limits.');
  if (typeof c.maxUSD !== 'number' || !Number.isFinite(c.maxUSD) || c.maxUSD < 0.01 || c.maxUSD > 25) throw Error('Daily estimated spending limit must be between $0.01 and $25.');
  if(c.automaticMode!==undefined&&typeof c.automaticMode!=='boolean')throw Error('Choose a valid automation mode.');
  return { ...defaultAutomationConfig, ...c, slots: [...c.slots].sort(), games: [...c.games] };
}
export function scanSlot(now, slots) {
  const shifted = new Date(new Date(now).getTime() + 330 * 60000), day = shifted.toISOString().slice(0, 10), time = shifted.toISOString().slice(11, 16);
  const previous = [...slots].sort().filter(s => s <= time).at(-1);
  return previous ? `${day}T${previous}:00+05:30` : `${new Date(shifted.getTime() - 86400000).toISOString().slice(0, 10)}T${[...slots].sort().at(-1)}:00+05:30`;
}
export function nextScan(now, slots) {
  const shifted = new Date(new Date(now).getTime() + 330 * 60000), time = shifted.toISOString().slice(11, 16), next = [...slots].sort().find(s => s > time);
  return `${new Date(shifted.getTime() + (next ? 0 : 86400000)).toISOString().slice(0, 10)}T${next ?? [...slots].sort()[0]}:00+05:30`;
}

// AI extractions remain drafts. Only exact date excerpts can qualify for calendar publication.
export function verifiedCalendar(candidate, source, page, now = new Date().toISOString()) {
  const normal = value => String(value).normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!candidate || !allowedSource(source, candidate.game) || !text(candidate.name, 180) || !normal(page).includes(normal(candidate.name)) || !date(candidate.startsOn) || candidate.endsOn !== null && !date(candidate.endsOn)) throw Error('Invalid event candidate.');
  const quotes = candidate.evidence;
  if (!Array.isArray(quotes) || !quotes.length || quotes.some(q => !text(q, 2000) || !normal(page).includes(normal(q)))) throw Error('Exact source excerpts are required.');
  const excerpt = normal(quotes.join(' '));
  if (!excerpt.includes(normal(candidate.name))) throw Error('The excerpts must identify the named event.');
  const mentions = day => {
    const d = new Date(day + 'T12:00:00Z'), month = d.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }).toLowerCase();
    return excerpt.includes(day) || excerpt.includes(String(d.getUTCFullYear())) && new RegExp(`\\b${month.slice(0, 3)}(?:${month.slice(3)})?\\.?\\b`).test(excerpt) && new RegExp(`\\b0?${d.getUTCDate()}(?:st|nd|rd|th)?\\b`).test(excerpt);
  };
  if (!mentions(candidate.startsOn) || candidate.endsOn && !mentions(candidate.endsOn)) throw Error('Event dates are not established by the excerpts.');
  if (/\b(cancelled|canceled|postponed|rescheduled)\b/i.test(quotes.join(' '))) throw Error('Schedule changes need review.');
  const d = emptyCompetition(candidate.game, candidate.name, candidate.startsOn, candidate.endsOn);
  // Calendar windows never establish live status or a completed competition.
  d.sources = [{ url: canonicalSource(source), label: new URL(source).hostname, checkedAt: now }];
  d.evidence = quotes.map(quote => ({ field: 'eventDates', quote, sourceUrl: d.sources[0].url }));
  const errors = validateCompetition(d); if (errors.length) throw Error(errors.join(' '));
  return d;
}
