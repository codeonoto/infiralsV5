import { emptyCompetition, allowedSource, validateCompetition } from './automation-model.mjs';
import { createHash } from 'node:crypto';

const slugs = { bgmi: 'bgmi', pubgm: 'pubg-mobile', ffmax: 'free-fire-max', pubg: 'pubg-pc', valorant: 'valorant', cs2: 'cs2', codm: 'call-of-duty-mobile' };
const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const dataHash = value => createHash('sha256').update(JSON.stringify(value,(key,v)=>/^(logoSrc|logoVariants|bannerSrc|logoBackground|logoSource|image|imageSrc|imageVariants)$/.test(key)?undefined:v)).digest('hex');

/** Read published source records only. This does not write to the existing Studio. */
export function legacyCompetition(event, publication = null, now = new Date().toISOString()) {
  const doc = publication?.document, e = doc?.event ?? event;
  const schedule = event.scheduled;
  const game = e.game ?? schedule?.game, name = e.name ?? schedule?.name;
  if (!game || !name) throw Error('Legacy event identity is missing.');
  const startsOn = e.startsOn ?? event.startsOn ?? null, endsOn = e.endsOn ?? event.endsOn ?? null;
  const d = emptyCompetition(game, name, startsOn, endsOn); d.id = event.id; d.legacyId = event.id;
  d.status = doc?.status ?? (schedule?.status === 'Ongoing' || e.status === 'Ongoing' ? 'ongoing' : schedule ? 'upcoming' : 'completed');
  const url = `https://infirals.in/esports/${slugs[game]}/events/${event.id}`;
  d.sources = [{ url, label: 'Existing INFIRALS published event record', checkedAt: now }];
  for (const s of [...(e.checkpoint?.sources ?? []), ...(schedule?.sources ?? [])]) if (allowedSource(s.url, game) && !d.sources.some(v => v.url === s.url)) d.sources.push({ url: s.url, label: s.label || new URL(s.url).hostname, checkedAt: now });
  d.evidence = [{ field: 'legacy published event', quote: JSON.stringify({ id: event.id, name, startsOn, endsOn, publishedAt: publication?.at ?? null }), sourceUrl: url }];
  d.organizer = e.archive?.organizers?.join(', ') || null; d.venue = schedule?.venue ?? null; d.prizePool = e.prizePool ?? schedule?.prizePool ?? null;
  d.teams = (e.archive?.teams ?? []).map(t => ({ id: t.id, name: t.name, roster: (t.roster ?? []).map(p => ({ id: p.id, name: p.name, role: p.role ?? 'Player' })) }));
  d.stages = (e.archive?.stages ?? []).map(s => ({ id: s.id, name: s.name, format: 'Battle royale', rules: (s.rules ?? []).map(r => typeof r === 'string' ? r : [r.group, r.rank, r.destination].filter(Boolean).join(' · ')) }));
  const matches = doc?.matches ?? e.archive?.matches ?? [];
  d.brMatches = matches.filter(m => (!m.status || m.status === 'completed') && m.results?.length && m.results.every(r => number(r.rank) !== null && number(r.eliminations ?? r.finish) !== null)).map(m => ({ id: m.id, stageId: m.stageId, startsAt: m.startsAt ?? null, map: m.map, expectedTeams: m.expectedTeams ?? m.results.length, sourceUrl: url, results: m.results.map(r => ({ teamId: r.teamId, placement: r.rank, eliminations: r.eliminations ?? r.finish, points: number(r.total) })) }));
  const knownStages = new Set(d.stages.map(s => s.id)); d.brMatches = d.brMatches.filter(m => knownStages.has(m.stageId));
  for (const stage of e.archive?.stages ?? []) if (stage.baseline?.rows?.length) d.standings.push({ stageId: stage.id, throughMatch: stage.baseline.throughMatch, sourceUrl: url, rows: stage.baseline.rows.map((r, i) => ({ teamId: r.teamId, rank: i + 1, played: r.played, points: r.placement + r.eliminations + (r.bonus ?? 0), wins: r.wins, eliminations: r.eliminations })) });
  const checkpoint = event.checkpoint;
  const finalStage = d.stages.find(s => s.name === checkpoint?.stage) ?? d.stages.at(-1);
  if (finalStage && checkpoint?.teams?.length && !d.standings.some(s => s.stageId === finalStage.id)) {
    const known = new Set(d.teams.map(t => t.id));
    const rows = checkpoint.teams.filter(t => known.has(t.id) && number(t.points) !== null && number(t.rank) !== null).map(t => ({ teamId: t.id, rank: t.rank, played: number(t.played), points: t.points, wins: number(t.wins), eliminations: number(t.eliminations) }));
    if (rows.length) d.standings.push({ stageId: finalStage.id, throughMatch: number(checkpoint.standingsAfter), sourceUrl: url, rows });
  }
  for (const player of e.archive?.players ?? []) for (const match of player.matches ?? []) {
    const team = d.teams.find(t => t.id === player.teamId), m = d.brMatches.find(v => v.id === match.matchId);
    if (!team?.roster.some(p => p.id === player.id) || !m) continue;
    d.statistics.push({ id: `${player.id}-${match.matchId}`, teamId: team.id, playerId: player.id, stageId: m.stageId, matchId: m.id, sourceUrl: url, metrics: { eliminations: number(match.finish), damage: number(match.damage), knocks: number(match.knocks), assists: number(match.assists) } });
  }
  d.awards = (e.awards ?? []).map(a => ({ title: a.title, recipient: a.playerName ?? a.name ?? 'Recipient pending', sourceUrl: url })).filter(a => a.title && a.recipient !== 'Recipient pending');
  d.coverage = d.brMatches.length || d.standings.length || d.teams.length ? 'partial' : 'calendar';
  d.missing = ['External source refresh', 'Coverage completeness review'];
  const errors = validateCompetition(d); if (errors.length) throw Error(`${event.id}: ${errors.join(' ')}`);
  return d;
}

/** Mirror published/catalog data without writing to the existing PostgreSQL Studio. */
export function syncLegacy(store, snapshot, now = new Date().toISOString()) {
  const deleted = new Set(snapshot.deleted ?? []), publications = new Map(snapshot.published.map(p => [p.id, p]));
  const events = new Map(snapshot.catalog.map(e => [e.id, e]));
  for (const p of publications.values()) if (!events.has(p.id)) events.set(p.id, p.published.event);
  let imported = 0, held = 0;
  for (const id of deleted) {
    const old = store.record(id); if (!old?.draft.legacyId || old.locked && !old.published) continue;
    if (old.published) store.unpublish(id, old.revision, 'legacy-sync:deleted'); else store.lock(id, old.revision, true, 'legacy-sync:deleted');
  }
  for (const [id, event] of events) {
    if (deleted.has(id)) continue;
    const publication = publications.get(id), hash = createHash('sha256').update(JSON.stringify([event, publication?.published ?? null])).digest('hex');
    const key = 'legacy:' + id, previous = store.db.prepare('SELECT value FROM meta WHERE key=?').get(key)?.value;
    const dataKey='legacy-data:'+id, currentDataHash=dataHash([event,publication?.published??null]),previousDataHash=store.db.prepare('SELECT value FROM meta WHERE key=?').get(dataKey)?.value;
    // Upgrade from the original full-document hash without treating an image edit as a score correction.
    // With no prior data-only hash, retain the conservative original change check.
    if(previous===hash||previousDataHash===currentDataHash){store.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(dataKey,currentDataHash);store.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,hash);continue;}
    try {
      const document = legacyCompetition(event, publication ? { document: publication.published, at: publication.publishedAt } : null, now), old = store.record(id);
      if (!old) { store.write(document, { actor: 'legacy-sync', revision: 0, automated: true, verifiedAdapter: true, now }); imported++; }
      else if (previous) { store.propose(document, 'The original Studio publication changed. Reconcile it before resuming source updates.', now); if (!old.locked) store.lock(id, old.revision, true, 'legacy-sync:publication-changed'); held++; }
      store.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,hash);
      store.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(dataKey,currentDataHash);
    } catch { store.log('legacy-held', `${id}: existing event could not be mirrored. Review its source schema.`, now); held++; }
  }
  return { imported, held };
}
