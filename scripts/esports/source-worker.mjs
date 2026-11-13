import { allowedSource } from '../../src/lib/esports/automation-model.mjs';
import { inventoryAdapters, resultAdapters, pubgRelatedSources,esportsamazeRelatedSources } from '../../src/lib/esports/source-adapters.mjs';
import {competitionLifecycle} from '../../src/lib/esports/automation-lifecycle.mjs';

export const sourceSeeds = [
  { game: 'pubg', url: 'https://pubgesports.com/en/tournament?YEAR=2026&REGION_TYPE=ALL&SIZE=100', adapter: 'inventory-pubg' },
  { game: 'valorant', url: 'https://valorantesports.com/en-US/results/117200126947483851/stage/117200188348360454', adapter: 'inventory-riot' },
  { game: 'cs2', url: 'https://blast.tv/cs/tournaments/rivals-2026-season-1', adapter: 'inventory-blast' },
  { game: 'bgmi', url: 'https://esportsamaze.com/bgmi/tournaments', adapter: 'inventory-esportsamaze' },
  { game: 'pubgm', url: 'https://esports.pubgmobile.com/', adapter: 'inventory-pubgm' },
  { game: 'ffmax', url: 'https://esports.ff.garena.co.id/pertandingan', adapter: 'inventory-garena' },
  ...['EU', 'IN', 'JP', 'NA', 'SA'].map(region => ({ game: 'codm', url: `https://playmobile.gg/game/codm/tournaments?region=${region}`, adapter: 'inventory-codm' })),
];
export function seedSources(store) { for (const seed of sourceSeeds) store.registerSource({ ...seed, pollMinutes: 1440 }); }

export function identifyAdapter(game, address) {
  const u = new URL(address), path = u.pathname;
  if (game === 'pubg' && /pubgesports\.com$/.test(u.hostname) && /\/tournament\/\d+/.test(path)) return { adapter: 'pubg', context: { tournamentId: Number(path.match(/\/tournament\/(\d+)/)[1]) } };
  if (game === 'valorant' && /valorantesports\.com$/.test(u.hostname) && /\/results\/\d+\/stage\/\d+/.test(path)) { const ids = path.match(/\/results\/(\d+)\/stage\/(\d+)/); return { adapter: 'riot', context: { tournamentId: ids[1], stageId: ids[2] } }; }
  if (game === 'cs2' && u.hostname === 'blast.tv' && path.startsWith('/cs/tournaments/')) return { adapter: 'blast', context: { tournamentId: path.split('/')[3] } };
  if (game === 'codm' && u.hostname === 'playmobile.gg' && path.startsWith('/game/codm/tournaments/')) return { adapter: 'codm', context: { slug: path.split('/')[4] } };
  if (game === 'bgmi' && u.hostname === 'esportsamaze.com' && /\/bgmi\/tournaments\/[^/]+/.test(path)) return { adapter: 'esportsamaze', context: { slug: path.split('/')[3] } };
  return { adapter: 'ai', context: {} };
}

export async function readSource(store, job, request = fetch) {
  let url = job.url;
  for (let redirects = 0; redirects <= 3; redirects++) {
    if (!allowedSource(url, job.game)) throw Error('Source redirected outside the registered game hosts.');
    const reservation = store.reserve('direct', job.game, 0);
    const response = await request(url, { redirect: 'manual', headers: { 'User-Agent': 'INFIRALS-Esports/1.0 (+https://infirals.in)', Accept: 'text/html,application/json' }, signal: AbortSignal.timeout(25000) });
    store.settle(reservation, 0, 0, 0, 'recorded');
    if (response.status >= 300 && response.status < 400) { const location = response.headers.get('location'); if (!location) throw Error('Source redirect has no destination.'); url = new URL(location, url).href; continue; }
    if (!response.ok) throw Error(`Source returned HTTP ${response.status}.`);
    const contentType = response.headers.get('content-type') ?? '';
    if (!/text\/html|application\/json/.test(contentType)) throw Error('Source does not provide a supported public data page.');
    if (Number(response.headers.get('content-length') ?? 0) > 8 * 1024 * 1024) throw Error('Source exceeds the response size limit.');
    const reader = response.body?.getReader(); if (!reader) throw Error('Source response is empty.');
    const chunks = []; let length = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; length += value.byteLength; if (length > 8 * 1024 * 1024) { await reader.cancel(); throw Error('Source exceeds the response size limit.'); } chunks.push(value); }
    return Buffer.concat(chunks).toString('utf8');
  }
  throw Error('Source redirected too many times.');
}

async function readPubgm(store, job, request) {
  async function query(endpoint, body) {
    const reservation = store.reserve('direct', 'pubgm', 0);
    const r = await request(`https://prod-pubgm-sg-esports.playerinfinite.com/logic/${endpoint}`, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    store.settle(reservation, 0, 0, 0, 'recorded'); if (!r.ok) throw Error(`Source returned HTTP ${r.status}.`);
    const text = await r.text(); if (text.length > 4 * 1024 * 1024) throw Error('Source exceeds the response size limit.');
    const value = JSON.parse(text); if (value.code !== 0 || value.data === undefined) throw Error('The official PUBG Mobile source is unavailable.'); return value.data;
  }
  if (job.adapter === 'inventory-pubgm') return query('get_event_list', { year: 2026, region_id: 0, status: 0, keyword: '', level: '', page_size: 100, display: 'official' });
  if (!Number.isInteger(job.context.eventId) || job.context.eventId < 1 || job.context.eventId > 1000) throw Error('The PUBG Mobile event ID is invalid.');
  const info = await query('get_event_info', { event_id: job.context.eventId }), rankings = {};
  if (!Array.isArray(info.phases) || info.phases.length > 30) throw Error('The PUBG Mobile phase schema changed.');
  for (const phase of info.phases) rankings[phase.id] = await query('get_event_team_rank', { event_id: job.context.eventId, phase_id: Number(phase.id), days: 0, num: 0 });
  return { info, rankings };
}

const normalized = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function eventMatch(store, document, descriptors = []) {
  const rows = store.eventIndex(document.game);
  const hints = [...new Set(descriptors.map(s => s.context?.legacyId).filter(Boolean))];
  if (hints.length === 1) { const legacy = rows.find(r => r.id === hints[0] && r.legacyId); if (legacy) return store.record(legacy.id); }
  const exact = rows.find(r => r.id === document.id); if (exact) return store.record(exact.id);
  const eventUrl = url => { const u = new URL(url); if (u.searchParams.has('event_id')) return u.origin + u.pathname + '?event_id=' + u.searchParams.get('event_id'); if (u.pathname.split('/').filter(Boolean).length < 3) return null; return u.origin + u.pathname.replace(/\/(standings|format|teams|statistics|overview)\/?$/, '').replace(/\/$/, ''); };
  const urls = descriptors.map(s => eventUrl(s.url)).filter(Boolean);
  const owners = store.db.prepare('SELECT event_id,url FROM sources WHERE game=? AND event_id IS NOT NULL').all(document.game).filter(s => urls.includes(eventUrl(s.url))).map(s => s.event_id);
  const matching = rows.filter(r => owners.includes(r.id) || normalized(r.name) === normalized(document.name) && (!r.startsOn || !document.startsOn || r.startsOn === document.startsOn) || r.legacyId && r.sources.some(s => urls.includes(eventUrl(s.url))));
  if (matching.length > 1) throw Error('Event identity is ambiguous. Review the duplicate candidates.');
  return matching[0] ? store.record(matching[0].id) : null;
}
function pollInterval(document, now) {
  const day = now.slice(0, 10);
  if (document.endsOn && document.endsOn < day || document.startsOn && Date.parse(document.startsOn) - Date.parse(day) > 7 * 86400000) return 1440;
  return 15;
}
export function resultCorrection(before, after) {
  if (!before) return false;
  for (const old of before.series) if (old.status === 'completed') {
    const next = after.series.find(v => v.id === old.id);
    if (!next || JSON.stringify([old.score, old.teamIds, old.maps]) !== JSON.stringify([next.score, next.teamIds, next.maps])) return true;
  }
  for (const old of before.brMatches) {
    const next = after.brMatches.find(v => v.id === old.id); if (!next || JSON.stringify(old.results) !== JSON.stringify(next.results)) return true;
  }
  for (const old of before.matchStandings ?? []) { const next = after.matchStandings?.find(v => v.id === old.id); if (!next || JSON.stringify(old.rows) !== JSON.stringify(next.rows)) return true; }
  for (const old of before.standings) { const next = after.standings.find(v => v.stageId === old.stageId); if (!next || (before.status === 'completed' || old.throughMatch === next.throughMatch) && JSON.stringify(old.rows) !== JSON.stringify(next.rows)) return true; }
  return false;
}

export async function processSource(store, job, { request = fetch, collector = null, now = new Date().toISOString() } = {}) {
  if (job.adapter === 'ai') {
    const old = store.record(job.eventId); if (!old) throw Error('The source event no longer exists.');
    if (old.locked) return { state: 'locked' };
    if (!collector) throw Error('The AI source reader needs the worker API key.');
    const proposal = await collector.enrich(old.draft, job.url, now);
    if(!store.config().automaticMode){store.propose(proposal, 'AI extracted source-backed details. Review the evidence before accepting.', now);return { state: 'review', events: 1 };}
    proposal.lifecycle={...proposal.lifecycle,...competitionLifecycle(proposal,now)};
    const stable=store.stableSource(job,proposal,now),publish=stable&&job.autoPublish&&store.config().autoPublishResults;
    const record=store.write(proposal,{actor:'deepseek-details',revision:old.revision,automated:true,verifiedAdapter:true,publish,sourceLease:job,now,reason:stable?null:'Waiting for stable source details.'});
    return {state:!record.managed?'review':publish?'published':'stabilizing',events:1};
  }
  const html = ['pubgm', 'inventory-pubgm'].includes(job.adapter) ? await readPubgm(store, job, request) : await readSource(store, job, request);
  if (job.adapter.startsWith('inventory-')) {
    const adapter = inventoryAdapters[job.adapter.slice(10)]; if (!adapter) throw Error('Source inventory adapter is not installed.');
    const events = await adapter(html, job.url, now); let added = 0;
    for (const entry of events) {
      const old = eventMatch(store, entry.document, entry.sources);
      if (old) { entry.document.id = old.id; if (old.draft.legacyId) entry.document.legacyId = old.draft.legacyId; }
      // An inventory refresh cannot replace detailed event data or a manual date correction.
      let document=entry.document;
      if(old&&(old.draft.coverage!=='calendar'||old.draft.teams.length||old.draft.stages.length)){
        document=structuredClone(old.draft);
        for(const key of ['startsOn','endsOn','organizer','venue','prizePool'])if(entry.document[key]!==null)document[key]=entry.document[key];
        if(entry.document.lifecycle?.sourceState){document.lifecycle=entry.document.lifecycle;document.status=entry.document.status;}
        document.sources=[...document.sources.filter(s=>s.url!==job.url),...entry.document.sources];
        document.evidence=[...document.evidence.filter(e=>e.sourceUrl!==job.url),...entry.document.evidence];
      }
      document.lifecycle={...document.lifecycle,...competitionLifecycle(document,now)};
      // Inventory status may close a feed, but cannot publish an unreviewed detailed result body.
      const publish=store.config().autoPublishCalendar&&document.coverage==='calendar'&&!document.legacyId;
      const record = old && (old.locked || !old.managed) ? old : store.write(document, { actor: 'source-inventory', revision: old?.revision ?? 0, automated: true,verifiedAdapter:document.coverage!=='calendar'||Boolean(document.teams.length||document.stages.length), publish, now, sourceLease: job, reason: 'Source-backed event inventory; result coverage is separate.' });
      if(store.config().automaticMode&&store.config().autoPublishResults&&entry.document.lifecycle?.sourceState)store.publishEventState(record.id,record.revision,entry.document,job,now);
      for (const descriptor of entry.sources) store.registerSource({ ...descriptor, game: entry.document.game, eventId: record.id, pollMinutes: pollInterval(record.draft, now) }, now);
      added++;
    }
    return { state: 'checked', events: added };
  }
  const old = store.record(job.eventId); if (!old) throw Error('The source event no longer exists.');
  if (old.locked) return { state: 'locked' };
  const adapter = resultAdapters[job.adapter]; if (!adapter) throw Error('Result adapter is not installed for this source.');
  let document = await adapter(html, old.draft, job.url, job.context, now);
  // Supplement structured results with explicitly evidenced scalar details/broadcasts.
  // A failed optional AI read never blocks the free, validated result adapter.
  const extraKey='details-at:'+job.eventId,lastExtra=store.db.prepare('SELECT value FROM meta WHERE key=?').get(extraKey)?.value;
  if(collector&&store.config().automaticMode&&!document.broadcasts?.length&&competitionLifecycle(document,now).phase==='ongoing'&&(!lastExtra||Date.parse(now)-Date.parse(lastExtra)>86400000)){
    store.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(extraKey,now);
    try{document=await collector.enrich(document,job.url,now);}catch{store.log('details-pending',`${document.id}: optional event details or broadcasts remain pending; structured result collection continues.`,now);}
  }
  if (job.adapter === 'pubg') for (const descriptor of pubgRelatedSources(html, job.url)) store.registerSource({ ...descriptor, game: job.game, eventId: job.eventId, pollMinutes: pollInterval(document, now) }, now);
  if(job.adapter==='esportsamaze')for(const descriptor of esportsamazeRelatedSources(html,job.url,job.context))store.registerSource({...descriptor,game:job.game,eventId:job.eventId,pollMinutes:pollInterval(document,now)},now);
  document.lifecycle={...document.lifecycle,...competitionLifecycle(document,now)};
  const stable = store.stableSource(job, document, now), correction = resultCorrection(old.published, document);
  const unresolved = document.series.some(m => m.status === 'reported');
  const legacySync = store.db.prepare("SELECT value FROM meta WHERE key='legacy-sync-at'").get()?.value;
  const automatic=store.config().automaticMode;
  const legacyReady = !document.legacyId || (old.published||automatic) && legacySync && Date.parse(now) - Date.parse(legacySync) < 30 * 60000;
  const publish = Boolean(store.config().autoPublishResults && job.autoPublish && stable && (!correction||automatic) && (!unresolved||automatic) && legacyReady);
  const reason = publish ? unresolved?'Available source data updated automatically. Some formats or scorecards remain unconfirmed.':null : correction ? 'Published results changed at the source. Waiting for a stable confirmed correction.' : unresolved&&!automatic ? 'A source decision or series format needs review.' : !legacyReady ? 'Waiting for a recent original-Studio sync before updating this event.' : !stable ? 'Waiting for another unchanged source observation.' : null;
  const record = store.write(document, { actor: `adapter:${job.adapter}`, revision: old.revision, automated: true, verifiedAdapter: true, publish, now, sourceLease: job, reason });
  if(publish&&correction)store.log('source-correction',`${document.id}: a stable, validated source correction was published; the previous revision is retained.`,now);
  return { state: publish?'published':!record.managed||!legacyReady||!automatic&&(correction||unresolved)?'review':stable?'ready':'stabilizing', events: 1 };
}

export async function runSources(store, { maxSources = 10, force = false, request = fetch, collector = null, onProgress = null, now = null } = {}) {
  store.heartbeat(now ?? undefined); if (!force && !store.config().enabled) return { state: 'paused', checked: 0 };
  let checked = 0;
  for (let n = 0; n < maxSources; n++) {
    if (!force && !store.config().enabled) break;
    const moment = now ?? new Date().toISOString(), job = store.claimSource(moment); if (!job) break;
    try {
      const result = await processSource(store, job, { request, collector, now: moment }); store.finishSource(job, { state: result.state, now: now ?? new Date().toISOString() }); checked++;
      onProgress?.({ game: job.game, source: new URL(job.url).hostname, state: result.state, events: result.events ?? 0 });
    } catch (error) {
      const budget = /budget reached/.test(error.message);
      const safe = budget || /^(Source |The |Confirm |Check |Completed |PUBG |Riot |CODM |BLAST |Garena |Result |Event |A |Unresolved )/.test(error.message) ? error.message.slice(0, 300) : 'Source schema or data changed. Review this source before importing.';
      store.finishSource(job, { state: budget ? 'budget-wait' : 'held', error: safe, now: now ?? new Date().toISOString() });
      onProgress?.({ game: job.game, source: new URL(job.url).hostname, state: 'held', reason: safe });
      if (budget) break;
    }
    store.heartbeat(now ?? undefined);
  }
  return { state: 'checked', checked };
}
