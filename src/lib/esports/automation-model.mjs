import { createHash } from 'node:crypto';

export const gameProfiles = {
  bgmi: { name: 'BGMI', format: 'battle-royale', hosts: ['kraftonindiaesports.com', 'krafton.in', 'skyesports.in', 'nodwingaming.com', 'esportsamaze.com'] },
  pubgm: { name: 'PUBG Mobile', format: 'battle-royale', hosts: ['esports.pubgmobile.com', 'pubgmobile.com'] },
  ffmax: { name: 'Free Fire', format: 'battle-royale', hosts: ['ffesports.com', 'ff.garena.com', 'ff.garena.co.id', 'garena.com'] },
  pubg: { name: 'PUBG PC', format: 'battle-royale', hosts: ['pubgesports.com', 'pubgesports.in', 'pubg.com'] },
  valorant: { name: 'VALORANT', format: 'tactical', hosts: ['valorantesports.com', 'playvalorant.com', 'riotgames.com'] },
  cs2: { name: 'Counter-Strike 2', format: 'tactical', hosts: ['pro.eslgaming.com', 'eslfaceitgroup.com', 'blast.tv', 'pgl.gg', 'starladder.com', 'hltv.org'] },
  codm: { name: 'Call of Duty Mobile', format: 'codm', hosts: ['callofduty.com', 'activision.com'] },
};
const databasePaths = { bgmi: '/pubgmobile/', pubgm: '/pubgmobile/', ffmax: '/freefire/', pubg: '/pubg/', valorant: '/valorant/', cs2: '/counterstrike/', codm: '/callofduty/' };
export const defaultAutomationConfig = {
  enabled: false, games: Object.keys(gameProfiles), slots: ['07:00', '17:00', '23:00'], year: 2026,
  autoPublishCalendar: false, autoPublishResults: false, maxSearch: 30, maxFetch: 60, maxModel: 60, maxDirect: 5000, maxUSD: .25,
  minimumStableSeconds: 600, automaticMode: false,
};
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const text = (value, max = 300) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const integer = (value, min = 0, max = 1000000) => Number.isInteger(value) && value >= min && value <= max;
export function allowedSource(url, game) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port && u.port !== '443' || !gameProfiles[game]) return false;
    if (/^(dev|staging|test|preview|localhost)\./i.test(u.hostname)) return false;
    if (u.hostname === 'infirals.in') {
      const slugs = { bgmi: 'bgmi', pubgm: 'pubg-mobile', ffmax: 'free-fire-max', pubg: 'pubg-pc', valorant: 'valorant', cs2: 'cs2', codm: 'call-of-duty-mobile' };
      return u.pathname.startsWith(`/esports/${slugs[game]}/`);
    }
    if (u.hostname === 'liquipedia.net') return u.pathname.toLowerCase().startsWith(databasePaths[game]);
    if (game === 'pubgm' && u.hostname === 'press.levelinfinite.com') return /^\/en(?:-US|-GB)?\/2026-PUBG-MOBILE-GLOBAL-CHAMPIONSHIP-FORMAT-AND-DETAILS-REVEALED(?:[-A-Z]*)\/?$/i.test(u.pathname);
    if (game === 'pubg' && u.hostname === 'esportsamaze.com') return /^\/pubg\/tournaments\/pubg-india-challenge-2026(?:\/format)?\/?$/.test(u.pathname);
    if (game === 'pubg' && u.hostname === 'www.talkesport.com') return u.pathname === '/news/pubg/pubg-india-challenge-2026-registration-schedule/';
    if (game === 'valorant' && u.hostname === 'www.vlr.gg' || game === 'valorant' && u.hostname === 'vlr.gg') return true;
    if (game === 'codm' && ['playmobile.gg', 'www.playmobile.gg'].includes(u.hostname)) return true;
    return gameProfiles[game].hosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
}
export function canonicalSource(url) {
  const u = new URL(url); u.hash = ''; for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) u.searchParams.delete(key);
  return u.href.replace(/\/$/, '');
}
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
export function validateCompetition(d) {
  try { return validateDocument(d); } catch { return ['Check event data collections and row fields.']; }
}
function validateDocument(d) {
  const errors = [];
  if (!d || d.version !== 1 || !gameProfiles[d.game] || !/^[a-z0-9-]{3,100}$/.test(d.id ?? '') || d.format !== gameProfiles[d.game].format || !text(d.name, 180)) return ['Invalid event identity or game format.'];
  if (d.startsOn !== null && !date(d.startsOn) || d.endsOn !== null && !date(d.endsOn) || d.startsOn && d.endsOn && d.endsOn < d.startsOn || d.startsOn > '2026-12-31' || d.startsOn && (d.endsOn ?? d.startsOn) < '2026-01-01' || d.startsOn === null && d.year !== 2026) errors.push('Provide valid event dates overlapping 2026.');
  if (!['unverified', 'upcoming', 'ongoing', 'completed', 'cancelled'].includes(d.status) || !['calendar', 'partial', 'complete'].includes(d.coverage)) errors.push('Choose an event status and coverage level.');
  for (const key of ['organizer', 'venue', 'prizePool']) if (d[key] !== null && !text(d[key])) errors.push(`Invalid ${key}.`);
  for (const key of ['teams', 'stages', 'series', 'brMatches', 'standings', 'awards', 'missing', 'sources', 'evidence']) if (!Array.isArray(d[key]) || d[key].length > 2000) errors.push(`Invalid ${key} collection.`);
  for (const key of ['fixtures', 'statistics', 'teamStatistics', 'matchStandings']) if (d[key] !== undefined && (!Array.isArray(d[key]) || d[key].length > (key === 'statistics' ? 50000 : 5000))) errors.push(`Invalid ${key} collection.`);
  if (errors.length) return errors;
  if (d.missing.some(v => !text(v)) || d.coverage === 'complete' && d.missing.length) errors.push('Complete coverage cannot contain missing data.');
  if(d.lifecycle?.sourceState && (!['upcoming','ongoing','completed','cancelled'].includes(d.lifecycle.sourceState) || !d.sources.some(s=>s.url===d.lifecycle.sourceUrl) || !Number.isFinite(Date.parse(d.lifecycle.observedAt)))) errors.push('Check the source-backed event lifecycle.');
  const asset=value=>typeof value==='string'&&value.startsWith('/')&&!value.startsWith('//')&&!/[\\\u0000-\u001f]/.test(value);
  if(d.media && (!Object.values({logo:d.media.logoSrc,banner:d.media.bannerSrc,...d.media.logoVariants,...d.media.teamLogos}).every(v=>v===undefined||asset(v)))) errors.push('Use saved site paths for manually supplied images.');
  if (d.supersededBy !== undefined && (typeof d.supersededBy !== 'string' || !/^[a-z0-9-]{3,100}$/.test(d.supersededBy) || d.supersededBy === d.id)) errors.push('Choose a different canonical event for this duplicate.');
  const sources = new Set(d.sources.map(s => s.url));
  if (!sources.size || d.sources.some(s => !allowedSource(s.url, d.game) || !text(s.label) || !Number.isFinite(Date.parse(s.checkedAt)))) errors.push('Use registered source URLs with real check times.');
  if (!d.evidence.length || d.evidence.some(e => !text(e.field, 100) || !text(e.quote, 2000) || !sources.has(e.sourceUrl))) errors.push('Add source evidence for this event.');
  const teams = new Set(d.teams.map(t => t.id)), stages = new Set(d.stages.map(s => s.id));
  if (teams.size !== d.teams.length || stages.size !== d.stages.length) errors.push('Team and stage IDs must be unique.');
  for (const t of d.teams) if (!text(t.id, 100) || !text(t.name) || !Array.isArray(t.roster) || t.roster.some(p => !text(p.id, 100) || !text(p.name) || !text(p.role)) || new Set(t.roster.map(p => p.id)).size !== t.roster.length) errors.push('Check team and player identities.');
  for (const s of d.stages) if (!text(s.id, 100) || !text(s.name) || !text(s.format) || !Array.isArray(s.rules) || s.rules.some(r => !text(r, 2000))) errors.push('Check the stage format and rules.');
  if (d.format === 'battle-royale' && d.series.length || d.format !== 'battle-royale' && (d.brMatches.length || d.standings.length)) errors.push('Results do not match this game format.');
  const ids = [...d.series, ...d.brMatches].map(m => m.id);
  if (new Set(ids).size !== ids.length) errors.push('Match IDs must be unique.');
  for (const m of d.brMatches) {
    if (!text(m.id, 100) || !stages.has(m.stageId) || !text(m.map) || !sources.has(m.sourceUrl) || !Array.isArray(m.results) || m.results.length < 2 || m.expectedTeams !== undefined && (!integer(m.expectedTeams, 2, 100) || m.results.length !== m.expectedTeams)) { errors.push('Check BR match identity, source and lobby.'); continue; }
    const ranks = m.results.map(r => r.placement);
    if (m.startsAt !== null && (!Number.isFinite(Date.parse(m.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(m.startsAt))) errors.push('Match times need an explicit timezone.');
    if (new Set(ranks).size !== ranks.length || Math.max(...ranks) !== ranks.length || Math.min(...ranks) !== 1 || new Set(m.results.map(r => r.teamId)).size !== ranks.length || m.results.some(r => !teams.has(r.teamId) || !integer(r.placement, 1, 100) || !integer(r.eliminations, 0, 200) || r.points !== null && !integer(r.points))) errors.push('A BR scorecard needs every team’s distinct finishing placement and eliminations.');
  }
  for (const s of d.series) {
    if (!text(s.id, 100) || !stages.has(s.stageId) || !Array.isArray(s.teamIds) || s.teamIds.length !== 2 || s.teamIds[0] && s.teamIds[0] === s.teamIds[1] || s.teamIds.some(t => t !== null && !teams.has(t)) || s.bestOf !== null && !integer(s.bestOf, 1, 9) || !['scheduled', 'live', 'completed', 'reported'].includes(s.status) || !sources.has(s.sourceUrl) || !Array.isArray(s.maps) || !Array.isArray(s.score) || s.score.length !== 2) { errors.push('Check series teams, stage, format and source.'); continue; }
    if (['live', 'completed'].includes(s.status) && (s.bestOf === null || s.teamIds.some(t => t === null))) errors.push('A live or completed series needs confirmed teams and format.');
    if (s.startsAt !== null && (!Number.isFinite(Date.parse(s.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(s.startsAt))) errors.push('Match times need an explicit timezone.');
    if (s.nextSeriesId !== null && (s.nextSeriesId === s.id || !d.series.some(m => m.id === s.nextSeriesId))) errors.push('Bracket progression must reference another series.');
    const needed = s.bestOf === null ? 9 : Math.floor(s.bestOf / 2) + 1;
    const draw = s.allowDraw === true && s.bestOf % 2 === 0 && s.score[0] === s.score[1] && s.score[0] * 2 === s.bestOf;
    if (s.score.some(n => n !== null && !integer(n, 0, needed)) || s.status === 'completed' && (s.score.some(n => n === null) || !draw && s.score.filter(n => n === needed).length !== 1)) errors.push('Completed series need a valid winning score.');
    const advantage = s.mapAdvantage ?? [0, 0];
    if (!Array.isArray(advantage) || advantage.length !== 2 || advantage.some(n => !integer(n, 0, needed - 1)) || advantage.every(n => n > 0)) errors.push('Check the source-confirmed map advantage.');
    if (new Set(s.maps.map(m => m.id)).size !== s.maps.length || s.bestOf !== null && s.maps.length + advantage.reduce((a, n) => a + n, 0) > s.bestOf) errors.push('Check map IDs and series length.');
    for (const m of s.maps) {
      const state = m.status ?? (m.winnerId ? 'completed' : 'scheduled');
      if (!text(m.id, 100) || !text(m.name) || !sources.has(m.sourceUrl) || !Array.isArray(m.score) || m.score.length !== 2 || m.score.some(n => n !== null && !integer(n)) || !['scheduled', 'live', 'completed'].includes(state) || d.format === 'codm' && !['Hardpoint', 'Search and Destroy', 'Control'].includes(m.mode)) { errors.push('Check map scores, winner and game mode.'); continue; }
      if (state === 'completed' && (m.score.some(n => n === null) || m.score[0] === m.score[1] || m.winnerId !== s.teamIds[m.score[0] > m.score[1] ? 0 : 1])) errors.push('Check map scores, winner and game mode.');
      if (state !== 'completed' && m.winnerId !== null) errors.push('An unfinished map cannot have a confirmed winner.');
    }
    if (s.maps.length && s.status === 'completed' && s.teamIds.some((t, i) => s.maps.filter(m => (m.status ?? (m.winnerId ? 'completed' : 'scheduled')) === 'completed' && m.winnerId === t).length + advantage[i] !== s.score[i])) errors.push('Map wins must agree with the final series score.');
    if (s.destinations) {
      if (!Array.isArray(s.destinations) || s.destinations.length > 2 || new Set(s.destinations.map(e => e.outcome)).size !== s.destinations.length) errors.push('Check bracket winner and loser destinations.');
      else for (const edge of s.destinations) { const target = d.series.find(m => m.id === edge.seriesId); if (!['win', 'loss'].includes(edge.outcome) || ![0, 1].includes(edge.slot) || !target || target === s) errors.push('Check bracket winner and loser destinations.'); else if (s.status === 'completed' && !draw && target.teamIds[edge.slot] !== null) { const winner = s.score[0] > s.score[1] ? 0 : 1; if (target.teamIds[edge.slot] !== s.teamIds[edge.outcome === 'win' ? winner : 1 - winner]) errors.push('Bracket destination contradicts the source result.'); } }
    }
  }
  const visiting = new Set(), visited = new Set();
  const visit = id => { if (visiting.has(id)) return false; if (visited.has(id)) return true; visiting.add(id); const row = d.series.find(s => s.id === id); for (const next of [...(row?.destinations ?? []).map(e => e.seriesId), ...(row?.nextSeriesId ? [row.nextSeriesId] : [])]) if (!visit(next)) return false; visiting.delete(id); visited.add(id); return true; };
  if (d.series.some(s => !visit(s.id))) errors.push('Bracket progression contains a cycle.');
  for (const b of d.standings) if (!stages.has(b.stageId) || b.throughMatch !== null && !integer(b.throughMatch, 1) || !sources.has(b.sourceUrl) || !Array.isArray(b.rows) || new Set(b.rows.map(r => r.teamId)).size !== b.rows.length || new Set(b.rows.map(r => r.rank)).size !== b.rows.length || b.rows.some(r => !teams.has(r.teamId) || !integer(r.rank, 1) || r.played !== null && !integer(r.played, 0, b.throughMatch ?? 1000000) || !integer(r.points) || r.wins !== null && !integer(r.wins, 0, r.played ?? 1000000) || r.eliminations !== null && !integer(r.eliminations))) errors.push('Check the cumulative standings and checkpoint.');
  const metrics = d.format === 'battle-royale' ? ['kills', 'eliminations', 'damage', 'knocks', 'assists', 'survivalSeconds', 'matches'] : ['kills', 'deaths', 'assists', 'damage', 'headshots', 'adr', 'acs', 'rating', 'matches', 'plants', 'defuses'];
  for (const stat of d.statistics ?? []) { const team = d.teams.find(t => t.id === stat.teamId); if (!text(stat.id, 100) || !team?.roster.some(p => p.id === stat.playerId) || !stages.has(stat.stageId) || !sources.has(stat.sourceUrl) || stat.matchId !== null && !ids.includes(stat.matchId) || !stat.metrics || Object.entries(stat.metrics).some(([k, v]) => !metrics.includes(k) || v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0))) errors.push('Check player statistics and their source scope.'); }
  for (const stat of d.teamStatistics ?? []) if (!text(stat.id, 100) || !teams.has(stat.teamId) || !stages.has(stat.stageId) || !sources.has(stat.sourceUrl) || !stat.metrics || Object.entries(stat.metrics).some(([k, v]) => !metrics.includes(k) || v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0))) errors.push('Check team statistics and their source scope.');
  for (const board of d.matchStandings ?? []) if (!text(board.id, 100) || !stages.has(board.stageId) || !sources.has(board.sourceUrl) || !text(board.map) || !Array.isArray(board.rows) || !board.rows.length || new Set(board.rows.map(r => r.teamId)).size !== board.rows.length || new Set(board.rows.map(r => r.scoreboardRank)).size !== board.rows.length || board.rows.some(r => !teams.has(r.teamId) || !integer(r.scoreboardRank, 1) || !integer(r.placementPoints) || !integer(r.eliminations) || !integer(r.points) || r.placementPoints + r.eliminations !== r.points)) errors.push('Check per-match scoreboard rows; scoreboard rank is not finishing placement.');
  const external = value => { try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } };
  if(d.broadcasts && (!Array.isArray(d.broadcasts)||d.broadcasts.length>300||d.broadcasts.some(b=>!text(b.id,150)||!text(b.title)||!external(b.url)||!sources.has(b.sourceUrl)||!['channel','live','recording'].includes(b.kind)))) errors.push('Check broadcast links and their event source.');
  for (const fixture of d.fixtures ?? []) if (!text(fixture.id, 150) || !stages.has(fixture.stageId) || !text(fixture.label) || !sources.has(fixture.sourceUrl) || ['broadcastUrl','resultImageUrl','teamListImageUrl'].some(k => fixture[k] !== undefined && !external(fixture[k])) || fixture.startsAt !== null && (!Number.isFinite(Date.parse(fixture.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(fixture.startsAt))) errors.push('Check fixture identities, timezone and source.');
  for (const key of ['statistics','teamStatistics','fixtures','matchStandings']) if (new Set((d[key] ?? []).map(v => v.id)).size !== (d[key] ?? []).length) errors.push('Check duplicate statistics, fixture or scoreboard IDs.');
  for (const a of d.awards) if (!text(a.title) || !text(a.recipient) || !sources.has(a.sourceUrl)) errors.push('Awards need a named recipient and source.');
  if (d.coverage === 'complete' && (!d.teams.length || !d.stages.length || !(d.brMatches.length || d.standings.length || d.series.length))) errors.push('Complete coverage needs participants, stages and results.');
  if (d.status === 'upcoming' && (d.brMatches.length || d.standings.length || d.series.some(s => s.status !== 'scheduled') || d.awards.length)) errors.push('Upcoming events cannot contain completed results.');
  return [...new Set(errors)];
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
