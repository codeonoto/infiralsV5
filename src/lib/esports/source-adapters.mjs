import { emptyCompetition, allowedSource, validateCompetition } from './automation-model.mjs';
import { flightData, nuxtData, remixData, walkData, safeDate } from './source-data.mjs';
import { parseDocument, DomUtils } from 'htmlparser2';

const date = value => safeDate(typeof value === 'string' ? value.replace(/^\$D/, '') : value instanceof Date ? value.toISOString() : value);
const finite = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const source = (url, now, label = new URL(url).hostname) => ({ url, label, checkedAt: now });
const overlap = (start, end) => (!start || start <= '2026-12-31') && (!end || end >= '2026-01-01');
const sourceId = (prefix, value) => `${prefix}-${String(value).replace(/[^a-zA-Z0-9_-]/g, '-')}`;

export function structuredCalendar(game, row, url, now = new Date().toISOString()) {
  if (!allowedSource(url, game) || !row.name || !overlap(row.startsOn, row.endsOn) || !row.startsOn && row.year !== 2026) throw Error('Source does not establish a 2026 event.');
  const d = emptyCompetition(game, row.name, row.startsOn ?? null, row.endsOn ?? null);
  d.sources = [source(url, now, row.sourceLabel)];
  d.evidence = [{ field: row.sourceField ?? 'structured event record', quote: JSON.stringify({ name: row.name, startsOn: row.startsOn ?? null, endsOn: row.endsOn ?? null, year: 2026 }), sourceUrl: url }];
  d.organizer = row.organizer ?? null; d.venue = row.venue ?? null; d.prizePool = row.prizePool ?? null;
  return d;
}

export function pubgInventory(html, url, now) {
  const data = nuxtData(html), root = Object.values(data.fetch ?? {}).find(v => Array.isArray(v.tournamentList));
  if (!root || root.activeYear !== 2026) throw Error('The PUBG source does not establish the 2026 season.');
  return root.tournamentList.filter(r => overlap(date(r.startAt), date(r.endAt))).map(row => ({
    document: structuredCalendar('pubg', { name: row.title, startsOn: date(row.startAt), endsOn: date(row.endAt), venue: row.place || null, prizePool: row.prize || null, sourceField: 'tournamentList' }, url, now),
    sources: [{ url: `https://pubgesports.com/en/tournament/${row.tournamentId}?detailType=ranking`, adapter: 'pubg', context: { tournamentId: row.tournamentId } }],
  }));
}

export function riotInventory(html, url, now) {
  const objects = [...walkData(flightData(html))], seen = new Set(), events = [];
  for (const league of objects.filter(v => v.__typename === 'League' && Array.isArray(v.tournaments))) for (const row of league.tournaments) {
    if (seen.has(row.id) || !date(row.startTime) || !date(row.endTime) || !overlap(date(row.startTime), date(row.endTime))) continue;
    if (!/2026/.test(`${row.name} ${row.slug} ${row.season?.name}`)) continue;
    seen.add(row.id);
    const name = `${league.name} ${row.name}`;
    const document = structuredCalendar('valorant', { name, startsOn: date(row.startTime), endsOn: date(row.endTime), sourceField: 'League.tournaments' }, url, now);
    document.id = sourceId('valorant-riot', row.id);
    events.push({ document,
      sources: (row.stages ?? []).map(stage => ({ url: `https://valorantesports.com/en-US/results/${row.id}/stage/${stage.id}`, adapter: 'riot', context: { tournamentId: row.id, stageId: stage.id } })) });
  }
  return events;
}

export async function blastInventory(html, url, now) {
  const data = await remixData(html), root = Object.values(data.loaderData ?? {}).find(v => v?.tournament);
  if (!root) throw Error('The BLAST tournament inventory is unavailable.');
  return [root.tournament, ...(root.circuitTournamentsPromise ?? [])].filter((row, index, rows) => row.circuit?.gameId === 'cs' && date(row.startDate) && overlap(date(row.startDate), date(row.endDate)) && rows.findIndex(v => v.id === row.id) === index).map(row => ({
    document: structuredCalendar('cs2', { name: row.name, startsOn: date(row.startDate), endsOn: date(row.endDate), prizePool: row.prizePool || null, venue: row.location || null, sourceLabel: /^BLAST/i.test(row.name) ? 'BLAST tournament record' : 'BLAST reported tournament record', sourceField: 'circuitTournaments' }, url, now),
    sources: [{ url: `https://blast.tv/cs/tournaments/${row.id}`, adapter: 'blast', context: { tournamentId: row.id } }],
  }));
}

export function bgmiInventory(html, url, now) {
  const rows = [...walkData(flightData(html))].filter(x => x.slug && x.name && x.game?.slug === 'bgmi' && date(x.startDate) && overlap(date(x.startDate), date(x.endDate)));
  const aliases = { 'battlegrounds-mobile-india-series-2026': 'bgis-2026', 'battlegrounds-mobile-india-pro-series-2026': 'bmps-2026', 'battlegrounds-mobile-india-showdown-2026': 'bmsd-2026', 'bgms-2026': 'bgms-2026', 'battlegrounds-mobile-india-international-cup-2026': 'bmic-2026' };
  return [...new Map(rows.map(row => [row.id, { document: structuredCalendar('bgmi', { name: row.name, startsOn: date(row.startDate), endsOn: date(row.endDate), prizePool: finite(row.prizePool) !== null && row.currency ? `${row.currency} ${row.prizePool}` : null, sourceLabel: 'eSportsAmaze reported event inventory', sourceField: 'tournaments' }, url, now), sources: [{ url: `https://esportsamaze.com/bgmi/tournaments/${row.slug}/standings`, adapter: 'esportsamaze', context: { slug: row.slug, legacyId: aliases[row.slug] ?? null } }] }])).values()];
}

export function pubgmInventory(rows, url, now) {
  if (!Array.isArray(rows)) throw Error('The official PUBG Mobile event inventory is unavailable.');
  return rows.filter(row => row.year === 2026 && date(row.start_date) && overlap(date(row.start_date), date(row.end_date))).map(row => ({
    document: structuredCalendar('pubgm', { name: row.full_name || row.short_name, startsOn: date(row.start_date), endsOn: date(row.end_date), sourceField: 'Official get_event_list, display=official, year=2026' }, url, now),
    sources: [{ url: `https://esports.pubgmobile.com/compdetail?event_id=${row.id}`, adapter: 'pubgm', context: { eventId: Number(row.id), legacyId: ({ 3: 'pmgo-2026-s1', 4: 'pmwc-2026', 5: 'pmgo-2026-s2' })[row.id] ?? null } }],
  }));
}

export function garenaInventory(html, url, now) {
  const rows = [...walkData(flightData(html))].filter(v => Array.isArray(v.matches)).flatMap(v => v.matches), names = new Set();
  for (const m of rows) { const title = /^(.*?2026)\b/.exec(m.title ?? '')?.[1]; if (title && m.datetimeIso?.startsWith('2026')) names.add(title); }
  return [...names].map(name => ({ document: structuredCalendar('ffmax', { name, startsOn: null, endsOn: null, year: 2026, sourceField: 'Garena published 2026 session schedule' }, url, now), sources: [{ url, adapter: 'garena', context: { eventName: name, legacyId: name === 'FFWS Global Finals 2026' ? 'ffws-global-2026' : null } }] }));
}

function prepare(document, url, now) {
  const d = structuredClone(document);
  d.sources = d.sources.filter(s => s.url !== url); d.sources.push(source(url, now));
  d.evidence = d.evidence.filter(e => e.sourceUrl !== url);
  d.fixtures ??= []; d.statistics ??= [];
  return d;
}
function checked(d) { const errors = validateCompetition(d); if (errors.length) throw Error(errors.join(' ')); return d; }
function addTeam(d, id, name, roster = []) {
  if (!id || !name || /^(TBD|TBA|TO BE DETERMINED)$/i.test(name)) return null;
  const key = String(id); const old = d.teams.find(t => t.id === key);
  if (!old && d.legacyId) { const matches = d.teams.filter(t => t.name.toLowerCase().replace(/[^a-z0-9]/g, '') === name.toLowerCase().replace(/[^a-z0-9]/g, '')); if (matches.length === 1) return matches[0].id; }
  if (!old) d.teams.push({ id: key, name, roster });
  return key;
}

export function pubgResults(html, document, url, context, now) {
  const data = nuxtData(html), root = Object.values(data.fetch ?? {}).find(v => v.currentTournament);
  if (!root || String(root.currentTournament.tournamentId) !== String(context.tournamentId)) throw Error('The PUBG event identity changed.');
  const d = prepare(document, url, now), stageId = sourceId('pubg-stage', root.activeMatchBigId);
  const stage = root.matchBigFilterList?.find(v => v.value === root.activeMatchBigId);
  if (!stage) throw Error('The PUBG standings stage is unknown.');
  if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: stage.label, format: 'Battle royale', rules: [] });
  const rows = root.rankingState?.rankingList ?? [];
  if (rows.length) {
    if (rows.some(r => !Number.isInteger(r.rank) || !Number.isInteger(r.total) || !Number.isInteger(r.place) || !Number.isInteger(r.kill) || r.place + r.kill !== r.total)) throw Error('PUBG standings arithmetic or schema changed.');
    for (const row of rows) addTeam(d, sourceId('pubg-team', row.teamId), row.teamDisplayTitle);
    const board = { stageId, throughMatch: null, sourceUrl: url, rows: rows.map(r => ({ teamId: sourceId('pubg-team', r.teamId), rank: r.rank, played: null, points: r.total, wins: finite(r.wwcd), eliminations: r.kill })) };
    d.standings = [...d.standings.filter(s => s.stageId !== stageId), board];
  }
  const stats = root.statState?.statList ?? [];
  for (const p of stats) {
    const teamId = addTeam(d, sourceId('pubg-team', p.teamId), p.teamDisplayTitle), playerId = sourceId('pubg-player', p.playerId);
    const team = d.teams.find(t => t.id === teamId); if (!team || !p.odapiParticipantName) continue;
    if (!team.roster.some(v => v.id === playerId)) team.roster.push({ id: playerId, name: p.odapiParticipantName, role: 'Player' });
    const id = `${stageId}-${playerId}`;
    d.statistics = [...d.statistics.filter(v => v.id !== id), { id, teamId, playerId, stageId, matchId: null, sourceUrl: url, metrics: { kills: finite(p.kills), damage: finite(p.dmgDealt), assists: finite(p.assist), matches: finite(p.matches) } }];
  }
  d.matchStandings ??= [];
  for (const day of root.matchState?.matchList ?? []) for (const m of day.matchList ?? []) {
    if (!Array.isArray(m.matchResultList) || !m.matchResultList.length) continue;
    const boardRows = m.matchResultList.map(r => ({ teamId: addTeam(d, sourceId('pubg-team', r.teamId), r.teamDisplayTitle), scoreboardRank: r.rank, placementPoints: r.place, eliminations: r.kill, points: r.total }));
    const id = sourceId('pubg-match', m.matchId);
    d.matchStandings = [...d.matchStandings.filter(b => b.id !== id), { id, stageId, map: m.mapType, sourceUrl: url, rows: boardRows }];
  }
  d.coverage = rows.length || stats.length || d.matchStandings.length ? 'partial' : d.coverage;
  d.missing = ['Actual finishing placements when absent from the source scoreboard', 'Verified overall match counts', 'Event completion confirmation'];
  d.evidence.push({ field: 'rankingState.rankingList', quote: JSON.stringify({ tournamentId: context.tournamentId, stage: stage.label, rows: rows.length }), sourceUrl: url });
  return checked(d);
}

export function pubgRelatedSources(html, url) {
  const root = Object.values(nuxtData(html).fetch ?? {}).find(v => v.currentTournament); if (!root) return [];
  const urls = new Map();
  for (const stage of root.matchBigFilterList ?? []) for (const tab of root.navList ?? []) {
    if (!['ranking', 'stats', 'match'].includes(tab.key) || !tab.to) continue;
    const target = new URL(tab.to, url); target.searchParams.set('MATCH_BIG', String(stage.value));
    urls.set(target.href, { url: target.href, adapter: 'pubg', context: { tournamentId: root.currentTournament.tournamentId } });
  }
  return [...urls.values()];
}

export function pubgmResults(payload, document, url, context, now) {
  const { info, rankings } = payload;
  if (String(info.id) !== String(context.eventId) || info.year !== 2026 || !Array.isArray(info.phases)) throw Error('The PUBG Mobile event identity changed.');
  const d = prepare(document, url, now); d.teamStatistics ??= [];
  const names = new Map();
  for (const phase of info.phases) for (const group of phase.groups ?? []) for (const team of group.teams ?? []) names.set(String(team.team_id), team.name);
  for (const phase of info.phases) {
    const stageId = sourceId('pubgm-phase', phase.id), rows = rankings[phase.id] ?? [];
    if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: phase.name, format: 'Battle royale', rules: [phase.promotion_rule, phase.elimination_rule].filter(Boolean) });
    if (!rows.length) continue;
    const board = [];
    for (const row of rows) {
      if (![row.kills, row.placement, row.extra_placement ?? 0, row.total, row.rank].every(n => Number.isInteger(n) && n >= 0) || row.kills + row.placement + (row.extra_placement ?? 0) !== row.total) throw Error('PUBG Mobile score arithmetic or schema changed.');
      const teamId = addTeam(d, sourceId('pubgm-team', row.team_id), row.team || names.get(String(row.team_id))); if (!teamId) throw Error('PUBG Mobile team identity is unresolved.');
      const candidates = Array.from({ length: phase.schedules?.length ?? 0 }, (_, i) => i + 1).filter(n => typeof row.avg_elims === 'number' && typeof row.avg_damage === 'number' && Math.abs(row.kills / n - row.avg_elims) < .006 && Math.abs(row.damage / n - row.avg_damage) < .006);
      const played = candidates.length === 1 ? candidates[0] : null;
      board.push({ teamId, rank: row.rank, played, points: row.total, wins: finite(row.wwcd), eliminations: row.kills, placementPoints: row.placement, bonusPoints: row.extra_placement ?? 0 });
      const id = `${stageId}-${teamId}`;
      d.teamStatistics = [...d.teamStatistics.filter(t => t.id !== id), { id, teamId, stageId, sourceUrl: url, metrics: { eliminations: row.kills, damage: finite(row.damage), assists: finite(row.assists), matches: played } }];
    }
    const counts = [...new Set(board.map(r => r.played))], throughMatch = counts.length === 1 ? counts[0] : null;
    d.standings = [...d.standings.filter(s => s.stageId !== stageId), { stageId, throughMatch, sourceUrl: url, rows: board }];
    for (const fixture of phase.schedules ?? []) {
      const id = `${stageId}-schedule-${fixture.days}-${fixture.num}`;
      d.fixtures = [...d.fixtures.filter(f => f.id !== id), { id, stageId, startsAt: null, label: `${phase.name} · Day ${fixture.days} · Match ${fixture.num} · ${fixture.map}`, sourceUrl: url }];
    }
  }
  d.coverage = 'partial'; d.missing = ['Full per-match finishing placements', 'Individual player scorecards', 'Event completion confirmation'];
  d.evidence.push({ field: 'Official PUBG MOBILE event and phase rankings', quote: JSON.stringify({ eventId: info.id, phases: info.phases.map(p => ({ id: p.id, name: p.name, rows: rankings[p.id]?.length ?? 0 })) }), sourceUrl: url });
  return checked(d);
}

export function riotResults(html, document, url, context, now) {
  if (!url.includes(`/results/${context.tournamentId}/stage/${context.stageId}`)) throw Error('Riot source belongs to a different stage.');
  const objects = [...walkData(flightData(html))], cells = objects.filter(v => v.__typename === 'Cell' && Array.isArray(v.matches));
  if (!cells.length) throw Error('The official Riot bracket is unavailable.');
  const full = new Map();
  for (const m of objects.filter(v => v.__typename === 'Match' && v.structuralId && Array.isArray(v.matchTeams))) if (JSON.stringify(m).length > JSON.stringify(full.get(m.structuralId) ?? {}).length) full.set(m.structuralId, m);
  const d = prepare(document, url, now), structural = new Map([...full].map(([id, value]) => [id, sourceId('riot', value.id)]));
  const ownedStages = new Set();
  for (const cell of cells) {
    const stageId = sourceId(context.stageId, cell.slug ?? cell.name); ownedStages.add(stageId);
    if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: cell.name, format: 'Bracket round', rules: [] });
    for (const item of cell.matches) {
      const m = full.get(item.structuralId) ?? item;
      if (!Array.isArray(m.matchTeams) || m.matchTeams.length !== 2) throw Error('Riot match-team schema changed.');
      const teams = m.matchTeams.map(t => addTeam(d, t.teamId, t.name)), scores = m.matchTeams.map(t => finite(t.result?.gameWins));
      const bestOf = m.strategy?.count ?? context.bestOfByCell?.[cell.name] ?? null;
      const done = m.state === 'completed', outcomes = m.matchTeams.map(t => t.result?.outcome);
      if (done && (teams.some(t => t === null) || scores.some(s => s === null) || outcomes.filter(o => o === 'win').length !== 1 || outcomes[scores[0] > scores[1] ? 0 : 1] !== 'win')) throw Error('The Riot score and winner disagree.');
      // Completed scores without an evidenced series format remain held for this stage.
      const id = sourceId('riot', m.id), destinations = Object.entries(m.destinations ?? {}).flatMap(([outcome, target]) => target?.type === 'match' && structural.has(target.structuralId) ? [{ outcome, seriesId: structural.get(target.structuralId), slot: target.slot - 1 }] : []);
      const result = { id, stageId, teamIds: teams, startsAt: m.startTime ?? null, bestOf, status: done ? bestOf ? 'completed' : 'reported' : m.state === 'inProgress' && bestOf && teams.every(Boolean) ? 'live' : 'scheduled', score: scores, nextSeriesId: null, maps: [], destinations, sourceUrl: url };
      d.series = [...d.series.filter(s => s.id !== id), result];
    }
  }
  d.coverage = 'partial'; d.missing = ['Map-level results', 'Player statistics', 'Other tournament stages', 'Final event verification'];
  if (d.series.some(s => s.status === 'reported')) d.missing.push('Series format needs official-rule confirmation');
  if (d.series.some(m => m.status === 'live')) { d.status = 'ongoing'; d.liveUntil = new Date(Date.parse(now) + 15 * 60000).toISOString(); }
  d.evidence.push({ field: 'Riot stage matchDataById', quote: JSON.stringify({ tournamentId: context.tournamentId, stageId: context.stageId, rounds: cells.map(c => c.name) }), sourceUrl: url });
  return checked(d);
}

export async function blastResults(html, document, url, context, now) {
  const data = await remixData(html), root = Object.values(data.loaderData ?? {}).find(v => v?.tournament);
  if (!root || root.tournament.id !== context.tournamentId) throw Error('BLAST source event identity changed.');
  const d = prepare(document, url, now), rows = root.tournamentMatchesPromise ?? [];
  if (!Array.isArray(rows)) throw Error('BLAST match schema changed.');
  const byId = new Map(rows.map(m => [m.id ?? m.uuid, m]));
  const bracketRows = [...walkData(root.tournamentBracketsPromise ?? [])].filter(m => m.teamA && m.teamB && m.uuid);
  for (const m of bracketRows) if (!byId.has(m.uuid)) byId.set(m.uuid, m);
  for (const raw of byId.values()) {
    if (raw.tournament && raw.tournament.id !== context.tournamentId) continue;
    const stageId = sourceId('blast-stage', raw.stage?.id ?? 'main');
    const rawFormat = raw.stage?.format ?? '', format = rawFormat.startsWith('single-elim') ? 'Single elimination' : rawFormat.startsWith('double-elim') ? 'Double elimination' : rawFormat.startsWith('gsl') ? 'GSL groups' : rawFormat.includes('swiss') ? 'Swiss stage' : 'Series';
    if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: raw.stage?.name ?? 'Event matches', format, rules: [] });
    const teams = [raw.teamA, raw.teamB].map(t => addTeam(d, t?.id ?? t?.uuid, t?.name));
    const bestOf = Number(/^BO([1-9])$/.exec(raw.type ?? '')?.[1]) || null, score = [finite(raw.teamAScore), finite(raw.teamBScore)];
    const ended = (raw.maps ?? []).filter(m => (m.endedAt || m.matchEndedTime) && Number.isInteger(m.teamAScore) && Number.isInteger(m.teamBScore) && m.teamAScore !== m.teamBScore);
    const mapWins = [ended.filter(m => m.teamAScore > m.teamBScore).length, ended.filter(m => m.teamBScore > m.teamAScore).length];
    const done = raw.hasFinished === true || raw.isCompleted === true || bestOf && score.includes(Math.floor(bestOf / 2) + 1) && score.every((n, i) => n === mapWins[i]);
    const status = done && bestOf && teams.every(Boolean) ? 'completed' : (raw.isLive === true || raw.hasStarted === true) && bestOf && teams.every(Boolean) ? 'live' : score.some(n => n > 0) ? 'reported' : 'scheduled';
    const rawTime = raw.scheduledAt ?? raw.timeOfSeries ?? null;
    const startsAt = rawTime instanceof Date ? rawTime.toISOString() : rawTime;
    if (done && startsAt && Date.parse(startsAt) > Date.parse(now)) throw Error('A completed source result has a future start time.');
    const id = sourceId('blast', raw.id ?? raw.uuid);
    const reportedMaps = (raw.maps ?? []).filter(m => m.endedAt || m.matchEndedTime);
    let maps = reportedMaps.filter(m => Number.isInteger(m.teamAScore) && Number.isInteger(m.teamBScore) && m.teamAScore !== m.teamBScore).map(m => ({ id: sourceId('map', m.id ?? m.uuid), name: m.name, mode: null, status: 'completed', score: [m.teamAScore, m.teamBScore], winnerId: teams[m.teamAScore > m.teamBScore ? 0 : 1], sourceUrl: url }));
    // A series score remains useful when the source has omitted one or more map scorecards.
    if (done && teams.some((t, i) => maps.filter(m => m.winnerId === t).length !== score[i])) maps = [];
    const destinations = [['win', raw.winnerGoesTo], ['loss', raw.loserGoesTo]].flatMap(([outcome, target]) => target && byId.has(target.seriesUUID) ? [{ outcome, seriesId: sourceId('blast', target.seriesUUID), slot: target.bracketPosition === 'POSITION_A' ? 0 : 1 }] : []);
    d.series = [...d.series.filter(s => s.id !== id), { id, stageId, teamIds: teams, bestOf, startsAt, status, score, maps, nextSeriesId: null, destinations, sourceUrl: url }];
  }
  d.coverage = d.series.length ? 'partial' : d.coverage; d.missing = ['Player statistics', 'Source reconciliation', 'Final event verification'];
  if (d.series.some(m => m.status === 'live')) { d.status = 'ongoing'; d.liveUntil = new Date(Date.parse(now) + 15 * 60000).toISOString(); }
  d.evidence.push({ field: 'BLAST tournamentMatches', quote: JSON.stringify({ id: context.tournamentId, series: d.series.length }), sourceUrl: url });
  return checked(d);
}

export function garenaResults(html, document, url, context, now) {
  const lists = [...walkData(flightData(html))].filter(v => Array.isArray(v.matches) && v.matches.some(m => m.datetimeIso && m.watchHref));
  if (!lists.length) throw Error('Garena session schedule is unavailable.');
  const d = prepare(document, url, now), stageId = 'garena-sessions';
  if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: 'Published sessions', format: 'Battle royale', rules: [] });
  const sessions = new Map();
  for (const list of lists) for (const m of list.matches) {
    if (!m.title?.includes(context.eventName ?? 'FFWS Global Finals 2026') || !m.datetimeIso || !/2026/.test(m.datetimeIso)) continue;
    // This official Indonesia feed explicitly labels the timezone WIB (UTC+7).
    const startsAt = new Date(m.datetimeIso + '+07:00').toISOString(), id = `garena-${startsAt.replace(/[^0-9]/g, '')}`;
    const resultImageUrl = typeof m.resultImage === 'string' && m.resultImage.startsWith('https://') ? m.resultImage : undefined;
    sessions.set(id, { id, stageId, startsAt, label: m.title, sourceUrl: url, broadcastUrl: m.watchHref, resultImageUrl, teamListImageUrl: m.teamListImage?.startsWith('https://') ? m.teamListImage : undefined });
  }
  d.fixtures = [...(d.fixtures ?? []).filter(f => f.stageId !== stageId), ...sessions.values()];
  d.coverage = 'partial'; d.missing = ['Structured numerical results', 'Rosters', 'Player statistics', 'Other tournament stages'];
  d.evidence.push({ field: 'Garena matches', quote: JSON.stringify({ sessions: sessions.size, timezone: 'WIB (UTC+07:00)', numericalResults: 'Not inferred from graphics' }), sourceUrl: url });
  return checked(d);
}

const elements = (root, name) => DomUtils.findAll(n => n.type === 'tag' && n.name === name, root.children ?? []);
const plain = node => DomUtils.textContent(node).replace(/\s+/g, ' ').trim();
function englishDate(text) {
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const match = /\b(\d{1,2})\s*(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s+(2026)\b/i.exec(text);
  return match ? `${match[3]}-${String(months.indexOf(match[2].toLowerCase()) + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}` : null;
}
export function codmInventory(html, url, now) {
  const expected = new URL(url).searchParams.get('region');
  const region = [...walkData(flightData(html))].find(v => Array.isArray(v.regions) && typeof v.region === 'string');
  if (expected && region?.region !== expected) throw Error('The CODM inventory returned a different region.');
  const root = parseDocument(html), events = new Map();
  for (const row of elements(root, 'tr')) {
    const link = elements(row, 'a').find(a => /\/game\/codm\/tournaments\/[a-z0-9-]+$/.test(a.attribs?.href ?? ''));
    const heading = elements(row, 'h2')[0], cells = (row.children ?? []).filter(n => n.type === 'tag' && n.name === 'td');
    if (!link || !heading || cells.length < 4) continue;
    const startsOn = englishDate(plain(cells[1])); if (!startsOn) continue;
    const eventUrl = new URL(link.attribs.href, url).href, name = plain(heading) + ' 2026';
    events.set(eventUrl, { document: structuredCalendar('codm', { name, startsOn, endsOn: null, prizePool: plain(cells[3]), sourceLabel: 'PLAYMOBILE official CODM WCPS platform', sourceField: 'Published tournament recap table' }, url, now), sources: [{ url: eventUrl, adapter: 'codm', context: { slug: eventUrl.split('/').at(-1) } }] });
  }
  return [...events.values()];
}

export function codmResults(html, document, url, context, now) {
  const roots = [...walkData(flightData(html))].filter(x => x.slug === context.slug && x.gameSlug === 'codm' && Array.isArray(x.initialMatches));
  const root = roots.sort((a, b) => b.initialMatches.length - a.initialMatches.length)[0];
  if (!root) throw Error('CODM public bracket data is unavailable.');
  const d = prepare(document, url, now), byId = new Map(root.initialMatches.map(m => [m.id, m]));
  for (const m of byId.values()) {
    const stageId = sourceId(context.slug, `stage-${m.stageNumber ?? 1}`);
    if (!d.stages.some(s => s.id === stageId)) d.stages.push({ id: stageId, name: `Stage ${m.stageNumber ?? 1}`, format: root.knockoutFormat ?? root.format ?? 'Series', rules: [] });
    const teams = [m.team1, m.team2].map(t => t ? addTeam(d, sourceId('codm-team', `${context.slug}-${t.tag ?? t.name}`), t.name) : null);
    const score = [finite(m.team1Score), finite(m.team2Score)], bestOf = finite(m.bestOf), needed = bestOf ? Math.floor(bestOf / 2) + 1 : null;
    const sourceCompleted = m.status === 'COMPLETED', standard = needed && score.filter(n => n === needed).length === 1 && score.every(n => n !== null && n <= needed);
    if (sourceCompleted && m.completedAt && Date.parse(m.completedAt) > Date.parse(now)) throw Error('A completed CODM result is dated in the future.');
    if (sourceCompleted && m.winnerSide && score[m.winnerSide === 'team1' ? 0 : 1] < score[m.winnerSide === 'team1' ? 1 : 0]) throw Error('CODM winner contradicts the source score.');
    const status = sourceCompleted ? standard && teams.every(Boolean) ? 'completed' : 'reported' : m.status === 'IN_PROGRESS' && teams.every(Boolean) && bestOf ? 'live' : 'scheduled';
    const result = { id: sourceId('codm', m.id), stageId, teamIds: teams, startsAt: m.scheduledAt ?? null, bestOf, status, score, nextSeriesId: m.nextMatchId && byId.has(m.nextMatchId) ? sourceId('codm', m.nextMatchId) : null, maps: [], sourceUrl: url };
    d.series = [...d.series.filter(s => s.id !== result.id), result];
  }
  if (root.eventStatus === 'COMPLETED') d.status = 'completed';
  else if (root.eventStatus === 'LIVE') { d.status = 'ongoing'; d.liveUntil = new Date(Date.parse(now) + 15 * 60000).toISOString(); }
  d.coverage = 'partial'; d.missing = ['Map and mode scorecards', 'Player statistics', 'Registered rosters'];
  if (d.series.some(s => s.status === 'reported')) d.missing.push('Nonstandard series decisions need source review');
  d.evidence.push({ field: 'PLAYMOBILE public bracket', quote: JSON.stringify({ eventId: root.eventId, status: root.eventStatus, matches: byId.size }), sourceUrl: url });
  return checked(d);
}

export function esportsamazeResults(html, document, url, context, now) {
  const root = [...walkData(flightData(html))].find(x => x.tournamentSlug === context.slug && Array.isArray(x.matches) && x.teams && x.stages);
  if (!root) throw Error('The eSportsAmaze event identity or score schema changed.');
  const d = prepare(document, url, now), norm = v => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  const teamIds = new Map();
  for (const [id, t] of Object.entries(root.teams)) {
    if (t.gameSlug && t.gameSlug !== 'bgmi') throw Error('The source contains another game.');
    const key = sourceId('esam', id), aliases = [t.name, t.displayName].filter(Boolean).map(norm);
    const legacyTeams = d.legacyId ? d.teams.filter(v => !v.id.startsWith('esam-') && (v.sourceIds?.[url] === id || aliases.includes(norm(v.name)))) : [];
    if (legacyTeams.length > 1) throw Error('Unresolved source team alias. Review the identity mapping.');
    const teamId = legacyTeams[0]?.id ?? addTeam(d, key, t.displayName ?? t.name);
    const team = d.teams.find(t => t.id === teamId); if (team) team.sourceIds = { ...team.sourceIds, [url]: id };
    if (teamId !== key) {
      for (const match of d.brMatches) for (const row of match.results) if (row.teamId === key) row.teamId = teamId;
      for (const board of d.standings) for (const row of board.rows) if (row.teamId === key) row.teamId = teamId;
      for (const row of d.teamStatistics ?? []) if (row.teamId === key) row.teamId = teamId;
      if (!(d.statistics ?? []).some(row => row.teamId === key)) d.teams = d.teams.filter(v => v.id !== key);
    }
    teamIds.set(id, teamId);
  }
  for (const stage of root.stages) {
    const old = d.stages.filter(s => norm(s.name) === norm(stage.stageName));
    if (old.length > 1) throw Error('Unresolved stage identity.');
    const stageId = old[0]?.id ?? sourceId('esam-stage', norm(stage.stageName));
    if (!old.length) d.stages.push({ id: stageId, name: stage.stageName, format: 'Battle royale', rules: [] });
    for (const m of root.matches.filter(m => m.stageName === stage.stageName && m.status === 'COMPLETED')) {
      if (!m.results?.length) continue;
      if (m.results.some(r => ![r.rank, r.placePoints, r.elimsPoints, r.bonusPoints ?? 0, r.totalPoints].every(Number.isInteger) || r.placePoints + r.elimsPoints + (r.bonusPoints ?? 0) !== r.totalPoints || r.wwcd !== (r.rank === 1))) throw Error('The source score arithmetic or finishing-placement schema changed.');
      const sourceKey = sourceId('esam-match', m.id), results = m.results.map(r => ({ teamId: teamIds.get(r.teamId), placement: r.rank, eliminations: r.elimsPoints, points: r.totalPoints }));
      const signature = rows => JSON.stringify(rows.map(r => [r.teamId, r.placement, r.eliminations]).sort((a,b) => String(a[0]).localeCompare(String(b[0]))));
      const registered = d.brMatches.find(v => v.sourceIds?.[url] === m.id);
      const originals = d.brMatches.filter(v => v.stageId === stageId && v.map === m.mapName && v.id !== sourceKey && !v.id.startsWith('esam-match-'));
      const same = originals.filter(v => signature(v.results) === signature(results));
      const explicit = context.matchIds?.[m.id];
      const mapped = explicit ? d.brMatches.find(v => v.id === explicit && v.stageId === stageId && v.map === m.mapName) : null;
      if (explicit && !mapped || same.length > 1) throw Error('Unresolved source-to-existing match identity. Review the match mapping.');
      const target = mapped ?? registered ?? same[0];
      if (d.legacyId && originals.length && !target) throw Error('Unresolved source-to-existing match identity. Review the match mapping.');
      const id = target?.id ?? sourceKey;
      d.brMatches = [...d.brMatches.filter(v => v.id !== id && v.id !== sourceKey), { id, stageId, startsAt: target?.startsAt ?? m.scheduledAt ?? null, map: m.mapName, expectedTeams: m.results.length, sourceIds: { ...target?.sourceIds, [url]: m.id }, sourceUrl: url, results }];
    }
  }
  d.coverage = d.brMatches.length ? 'partial' : d.coverage;
  d.missing = ['Source-ranked cumulative standings and tie-break confirmation', 'Player statistics', 'Event completion confirmation'];
  d.evidence.push({ field: 'eSportsAmaze published completed match results', quote: JSON.stringify({ slug: context.slug, matches: root.matches.filter(m => m.status === 'COMPLETED').length, placementField: 'results.rank', pointsField: 'results.totalPoints' }), sourceUrl: url });
  return checked(d);
}

export const resultAdapters = { pubg: pubgResults, pubgm: pubgmResults, riot: riotResults, blast: blastResults, garena: garenaResults, codm: codmResults, esportsamaze: esportsamazeResults };
export const inventoryAdapters = { pubg: pubgInventory, pubgm: pubgmInventory, garena: garenaInventory, riot: riotInventory, blast: blastInventory, esportsamaze: bgmiInventory, codm: codmInventory };
