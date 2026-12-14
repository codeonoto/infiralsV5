import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { defaultAutomationConfig, validateAutomationConfig, validateCompetition, nextScan, gameProfiles, scanSlot, allowedSource, canonicalSource } from './automation-model.mjs';
import {competitionLifecycle,competitionFeedDocument} from './automation-lifecycle.mjs';
const stableJSON=value=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);

function contentHash(document) {
  const d = structuredClone(document); d.sources = d.sources.map(s => ({ ...s, checkedAt: '' })).sort((a,b)=>a.url.localeCompare(b.url)); d.liveUntil = null;
  if(d.lifecycle)d.lifecycle.observedAt='';
  return createHash('sha256').update(stableJSON(d)).digest('hex');
}

/** One durable database shared by the website and workers on the same host. */
export class AutomationStore {
  constructor(path = process.env.ESPORTS_AUTOMATION_DB?.trim() || resolve('.local/esports-automation.sqlite')) {
    // Runtime data lives outside the deployment bundle. Never trace this configured path.
    if (path !== ':memory:') mkdirSync(/* turbopackIgnore: true */ dirname(resolve(/* turbopackIgnore: true */ path)), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA busy_timeout=10000; PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1),document TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,game TEXT NOT NULL,revision INTEGER NOT NULL,draft TEXT NOT NULL,published TEXT,checked_at TEXT NOT NULL,published_at TEXT,locked INTEGER NOT NULL DEFAULT 0,reason TEXT);
      CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,event_id TEXT NOT NULL,at TEXT NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,document TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS jobs(game TEXT NOT NULL,period TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'queued',count INTEGER NOT NULL DEFAULT 0,checked_at TEXT,error TEXT,lease TEXT,lease_until TEXT,PRIMARY KEY(game,period));
      CREATE TABLE IF NOT EXISTS usage(id TEXT PRIMARY KEY,day TEXT NOT NULL,game TEXT,kind TEXT NOT NULL,at TEXT NOT NULL,estimated_usd REAL NOT NULL,input_tokens INTEGER NOT NULL DEFAULT 0,output_tokens INTEGER NOT NULL DEFAULT 0,state TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY,at TEXT NOT NULL,action TEXT NOT NULL,message TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY,event_id TEXT,game TEXT NOT NULL,url TEXT NOT NULL,adapter TEXT NOT NULL,context TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,auto_publish INTEGER NOT NULL DEFAULT 0,poll_minutes INTEGER NOT NULL DEFAULT 180,next_check TEXT NOT NULL,last_checked TEXT,state TEXT NOT NULL DEFAULT 'queued',error TEXT,lease TEXT,lease_until TEXT,manual_requested INTEGER NOT NULL DEFAULT 0,stability_hash TEXT,stable_since TEXT,failures INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS sources_due ON sources(enabled,next_check);
      CREATE TABLE IF NOT EXISTS proposals(id INTEGER PRIMARY KEY,event_id TEXT NOT NULL,at TEXT NOT NULL,reason TEXT NOT NULL,document TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
    this.db.exec('CREATE TABLE IF NOT EXISTS source_hosts(host TEXT PRIMARY KEY,next_allowed TEXT NOT NULL)');
    if (!this.db.prepare('PRAGMA table_info(events)').all().some(r => r.name === 'managed')) this.db.exec('ALTER TABLE events ADD COLUMN managed INTEGER NOT NULL DEFAULT 1');
    this.db.prepare('INSERT OR IGNORE INTO settings VALUES(1,?)').run(JSON.stringify(defaultAutomationConfig));
  }
  close() { this.db.close(); }
  transaction(fn) { this.db.exec('BEGIN IMMEDIATE'); try { const result = fn(); this.db.exec('COMMIT'); return result; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  config() { return { ...defaultAutomationConfig, ...JSON.parse(this.db.prepare('SELECT document FROM settings WHERE id=1').get().document) }; }
  configure(config, actor) { const c = validateAutomationConfig(config); this.transaction(() => { this.db.prepare('UPDATE settings SET document=? WHERE id=1').run(JSON.stringify(c)); this.log('settings', `Schedule updated by ${actor}.`); }); return c; }
  log(action, message, now = new Date().toISOString()) { this.db.prepare('INSERT INTO logs(at,action,message) VALUES(?,?,?)').run(now, action, message.slice(0, 500)); }
  seed(year = 2026, games = this.config().games) {
    if (year !== 2026 || games.some(g => !gameProfiles[g])) throw Error('Unsupported backfill scope.');
    this.transaction(() => { for (const game of games) for (let month = 1; month <= 12; month++) this.db.prepare('INSERT OR IGNORE INTO jobs(game,period) VALUES(?,?)').run(game, `${year}-${String(month).padStart(2, '0')}`); });
  }
  schedule(now = new Date().toISOString()) {
    const c = this.config(); if (!c.enabled) return false;
    const slot = scanSlot(now, c.slots);
    return this.transaction(() => {
      if (this.db.prepare("SELECT value FROM meta WHERE key='slot'").get()?.value === slot) return false;
      this.db.prepare("INSERT INTO meta VALUES('slot',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(slot);
      const local = new Date(new Date(now).getTime() + 330 * 60000).toISOString().slice(0, 7);
      for (const game of c.games) this.db.prepare("INSERT INTO jobs(game,period) VALUES(?,?) ON CONFLICT(game,period) DO UPDATE SET state=CASE WHEN state='running' THEN state ELSE 'queued' END,error=NULL").run(game, local);
      if(c.automaticMode)this.db.prepare(`UPDATE jobs SET state='queued',error=NULL WHERE game IN (${c.games.map(()=>'?').join(',')}) AND period LIKE '2026-%' AND ((state='held' AND checked_at<?) OR (state='scanned' AND checked_at<?))`).run(...c.games,new Date(Date.parse(now)-86400000).toISOString(),new Date(Date.parse(now)-7*86400000).toISOString());
      this.db.prepare(`UPDATE sources SET next_check=?,state=CASE WHEN state='running' THEN state ELSE 'queued' END WHERE enabled=1 AND game IN (${c.games.map(() => '?').join(',')}) AND (adapter LIKE 'inventory-%' OR event_id IN (SELECT id FROM events WHERE json_extract(draft,'$.endsOn')>=? OR json_extract(draft,'$.endsOn') IS NULL))`).run(now, ...c.games, now.slice(0, 10));
      this.log('scheduled', `Discovery queued for ${slot}.`, now); return true;
    });
  }
  claim(now = new Date().toISOString()) {
    return this.transaction(() => {
      const games = this.config().games, placeholders = games.map(() => '?').join(',');
      const current = new Date(Date.parse(now) + 330 * 60000).toISOString().slice(0, 7);
      const row = this.db.prepare(`SELECT * FROM jobs WHERE game IN (${placeholders}) AND (state='queued' OR state='running' AND lease_until<?) ORDER BY checked_at IS NOT NULL,CASE WHEN period=? THEN 0 WHEN period<? THEN 1 ELSE 2 END,period DESC,game LIMIT 1`).get(...games, now, current, current);
      if (!row) return null;
      const lease = randomUUID(), until = new Date(Date.parse(now) + 15 * 60000).toISOString();
      this.db.prepare("UPDATE jobs SET state='running',lease=?,lease_until=? WHERE game=? AND period=?").run(lease, until, row.game, row.period);
      return { ...row, lease };
    });
  }
  finish(job, count, error = null, now = new Date().toISOString()) {
    const state = error ? 'held' : 'scanned';
    const result = this.db.prepare('UPDATE jobs SET state=?,count=?,checked_at=?,error=?,lease=NULL,lease_until=NULL WHERE game=? AND period=? AND lease=? AND lease_until>?').run(state, count, now, error, job.game, job.period, job.lease, now);
    if (!result.changes) throw Error('The job lease expired. Its results were not committed.');
    this.log(state, `${job.game} ${job.period}: ${error ?? `${count} source-backed candidates. Search coverage remains partial.`}`, now);
  }
  retry() { this.db.prepare("UPDATE jobs SET state='queued',error=NULL WHERE state='held'").run(); this.db.prepare("UPDATE sources SET next_check=?,state='queued',error=NULL WHERE state IN ('held','budget-wait') AND lease IS NULL").run(new Date().toISOString()); }
  reserve(kind, game, maximumUSD, now = new Date().toISOString()) {
    return this.transaction(() => {
      const c = this.config(), day = now.slice(0, 10), cap = { search: c.maxSearch, fetch: c.maxFetch, model: c.maxModel, direct: c.maxDirect }[kind];
      if (!cap || !Number.isFinite(maximumUSD) || maximumUSD < 0) throw Error('Invalid usage reservation.');
      const total = this.db.prepare('SELECT COALESCE(SUM(estimated_usd),0) usd FROM usage WHERE day=?').get(day).usd;
      const count = this.db.prepare('SELECT count(*) n FROM usage WHERE day=? AND kind=?').get(day, kind).n;
      if (count >= cap || total + maximumUSD > c.maxUSD) throw Error('Daily automation budget reached.');
      const id = randomUUID(); this.db.prepare("INSERT INTO usage(id,day,game,kind,at,estimated_usd,state) VALUES(?,?,?,?,?,?,'reserved')").run(id, day, game, kind, now, maximumUSD); return id;
    });
  }
  settle(id, usd, input = 0, output = 0, state = 'recorded') {
    if (![usd, input, output].every(n => Number.isFinite(n) && n >= 0)) throw Error('Invalid usage totals.');
    this.db.prepare('UPDATE usage SET estimated_usd=?,input_tokens=?,output_tokens=?,state=? WHERE id=?').run(usd, input, output, state, id);
  }
  record(id) { const r = this.db.prepare('SELECT * FROM events WHERE id=?').get(id); return r ? this.decode(r) : null; }
  decode(r) { return { id: r.id, game: r.game, revision: r.revision, draft: JSON.parse(r.draft), published: r.published ? JSON.parse(r.published) : null, checkedAt: r.checked_at, publishedAt: r.published_at, locked: Boolean(r.locked), managed: Boolean(r.managed), reason: r.reason }; }
  write(document, { actor, revision, publish = false, automated = false, verifiedAdapter = false, reason = null, now = new Date().toISOString(), job = null, sourceLease = null }) {
    const errors = validateCompetition(document); if (errors.length) throw Error(errors.join(' '));
    if (publish && document.supersededBy) throw Error('Choose the canonical event before publishing.');
    return this.transaction(() => {
      if (job && !this.db.prepare("SELECT 1 FROM jobs WHERE game=? AND period=? AND lease=? AND state='running' AND lease_until>?").get(job.game, job.period, job.lease, now)) throw Error('The job lease expired.');
      if (sourceLease && !this.db.prepare("SELECT 1 FROM sources WHERE id=? AND lease=? AND state='running' AND lease_until>?").get(sourceLease.id, sourceLease.lease, now)) throw Error('The source lease expired.');
      const old = this.record(document.id);
      if ((old?.revision ?? 0) !== revision) throw Error('CONFLICT');
      if (old && old.game !== document.game) throw Error('Event game cannot change.');
      if (automated && old?.locked) { this.log('locked', `${document.id}: preserved the editor lock.`, now); return old; }
      // Automated calendar discovery must never replace a detailed/manual record.
      if (automated && old && (!old.managed || !verifiedAdapter && (old.draft.coverage !== 'calendar' || old.draft.teams.length || old.draft.stages.length))) {
        this.propose(document, 'Editor changes preserved. Review the source proposal.', now);
        this.log('preserved', `${document.id}: editor changes preserved; source proposal saved.`, now); return old;
      }
      if (automated && !verifiedAdapter && (document.coverage !== 'calendar' || document.teams.length || document.series.length || document.brMatches.length || document.standings.length)) throw Error('Automated result extraction requires a validated result adapter.');
      const json = JSON.stringify(document), changed = !old || JSON.stringify(old.draft) !== json;
      const publicationChanged = publish && JSON.stringify(old?.published) !== json;
      if (automated && old && contentHash(old.draft) === contentHash(document) && (!publish || old.published && contentHash(old.published) === contentHash(document))) {
        this.db.prepare('UPDATE events SET draft=?,checked_at=?,reason=?,published=CASE WHEN ? THEN ? ELSE published END WHERE id=?').run(json, now, reason, publish ? 1 : 0, json, document.id);
        return this.record(document.id);
      }
      if (!changed && !publicationChanged) return old;
      this.db.prepare(`INSERT INTO events(id,game,revision,draft,published,checked_at,published_at,reason) VALUES(?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,draft=excluded.draft,published=excluded.published,checked_at=excluded.checked_at,published_at=excluded.published_at,reason=excluded.reason`).run(document.id, document.game, revision + 1, json, publish ? json : old?.published ? JSON.stringify(old.published) : null, now, publicationChanged ? now : old?.publishedAt ?? null, reason);
      this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(document.id, now, actor, publish ? 'publish' : 'save', json);
      this.db.prepare('UPDATE events SET managed=? WHERE id=?').run(automated ? 1 : 0, document.id);
      return this.record(document.id);
    });
  }
  lock(id, revision, locked, actor) {
    return this.transaction(() => { const old = this.record(id); if (!old || old.revision !== revision) throw Error('CONFLICT'); this.db.prepare('UPDATE events SET locked=?,revision=revision+1 WHERE id=?').run(locked ? 1 : 0, id); this.log('lock', `${id}: ${locked ? 'locked' : 'unlocked'} by ${actor}.`); return this.record(id); });
  }
  unpublish(id, revision, actor) {
    return this.transaction(() => {
      const old = this.record(id); if (!old || old.revision !== revision) throw Error('CONFLICT');
      this.db.prepare('UPDATE events SET published=NULL,published_at=NULL,revision=revision+1,locked=1 WHERE id=?').run(id);
      this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(id, new Date().toISOString(), actor, 'unpublish', JSON.stringify(old.published ?? old.draft));
      return this.record(id);
    });
  }
  resume(id, revision, actor) { return this.transaction(() => { const old = this.record(id); if (!old || old.revision !== revision) throw Error('CONFLICT'); this.db.prepare('UPDATE events SET locked=0,managed=1,revision=revision+1 WHERE id=?').run(id); this.log('resume', `${id}: automation resumed by ${actor}.`); return this.record(id); }); }
  publishEventState(id,revision,incoming,job,now){return this.transaction(()=>{
    const old=this.record(id);if(!old||old.revision!==revision)throw Error('CONFLICT');if(old.locked||!old.managed)return old;
    if(!this.db.prepare("SELECT 1 FROM sources WHERE id=? AND lease=? AND state='running' AND lease_until>?").get(job.id,job.lease,now))throw Error('The source lease expired.');
    // Expose verified calendar facts while a new event's detailed results stabilize.
    // Existing legacy pages retain their complete original publication until migration.
    if(!old.published){
      if(!this.config().autoPublishCalendar||incoming.coverage!=='calendar'||old.draft.legacyId||incoming.id!==id||incoming.game!==old.game)return old;
      const calendar=structuredClone(incoming);if(old.draft.media)calendar.media=old.draft.media;calendar.lifecycle={...calendar.lifecycle,...competitionLifecycle(calendar,now)};
      const errors=validateCompetition(calendar);if(errors.length)throw Error(errors.join(' '));
      this.db.prepare('UPDATE events SET published=?,published_at=? WHERE id=?').run(JSON.stringify(calendar),now,id);
      this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(id,now,'source-inventory','calendar-publish',JSON.stringify(calendar));return this.record(id);
    }
    if(!this.config().autoPublishResults||!incoming.lifecycle?.sourceState)return old;
    const d=structuredClone(old.published),url=incoming.lifecycle.sourceUrl;
    d.sources=[...d.sources.filter(s=>s.url!==url),...incoming.sources.filter(s=>s.url===url)];
    for(const key of ['startsOn','endsOn','organizer','venue','prizePool'])if(incoming[key]!==null)d[key]=incoming[key];
    d.lifecycle={...incoming.lifecycle};d.status=incoming.status;if(d.status!=='ongoing')d.liveUntil=null;
    d.lifecycle={...d.lifecycle,...competitionLifecycle(d,now)};
    const errors=validateCompetition(d);if(errors.length)throw Error(errors.join(' '));
    const changed=contentHash(d)!==contentHash(old.published);
    this.db.prepare('UPDATE events SET published=?,published_at=CASE WHEN ? THEN ? ELSE published_at END WHERE id=?').run(JSON.stringify(d),changed?1:0,now,id);
    if(changed)this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(id,now,'source-inventory','event-state',JSON.stringify(d));return this.record(id);
  });}
  updateMedia(id,revision,media,actor){return this.transaction(()=>{const old=this.record(id);if(!old||old.revision!==revision)throw Error('CONFLICT');const draft={...old.draft,media};const errors=validateCompetition(draft);if(errors.length)throw Error(errors.join(' '));const published=old.published?{...old.published,media}:null,now=new Date().toISOString();this.db.prepare('UPDATE events SET draft=?,published=?,published_at=CASE WHEN published IS NOT NULL THEN ? ELSE published_at END,revision=revision+1 WHERE id=?').run(JSON.stringify(draft),published?JSON.stringify(published):null,now,id);this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(id,now,actor,'images',JSON.stringify(draft));return this.record(id);});}
  registerSource({ game, eventId = null, url, adapter, context = {}, pollMinutes = 180, autoPublish = undefined }, now = new Date().toISOString()) {
    autoPublish??=Boolean(this.config().automaticMode&&!adapter.startsWith('inventory-'));
    const adapterGames = { pubg: 'pubg', riot: 'valorant', blast: 'cs2', esportsamaze: 'bgmi', codm: 'codm', garena: 'ffmax', pubgm: 'pubgm', ai: game };
    if (!gameProfiles[game] || !allowedSource(url, game) || typeof adapter !== 'string' || adapterGames[adapter.replace(/^inventory-/, '')] !== game || !Number.isInteger(pollMinutes) || pollMinutes < 5 || pollMinutes > 10080 || typeof autoPublish !== 'boolean' || !context || Array.isArray(context) || typeof context !== 'object' || JSON.stringify(context).length > 20000) throw Error('Choose a registered source and supported adapter.');
    const canonical = canonicalSource(url), id = createHash('sha256').update(game + '|' + (eventId ?? '') + '|' + canonical).digest('hex').slice(0, 32);
    if (eventId && this.record(eventId)?.game !== game) throw Error('The source belongs to another event.');
    this.db.prepare(`INSERT INTO sources(id,event_id,game,url,adapter,context,poll_minutes,next_check,auto_publish) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET context=json_patch(excluded.context,sources.context),adapter=excluded.adapter`).run(id, eventId, game, canonical, adapter, JSON.stringify(context), pollMinutes, now, autoPublish ? 1 : 0);
    return id;
  }
  source(id) { const r = this.db.prepare('SELECT * FROM sources WHERE id=?').get(id); return r ? this.decodeSource(r) : null; }
  decodeSource(r) { return { id: r.id, eventId: r.event_id, game: r.game, url: r.url, adapter: r.adapter, context: JSON.parse(r.context), enabled: Boolean(r.enabled), autoPublish: Boolean(r.auto_publish), pollMinutes: r.poll_minutes, nextCheck: r.next_check, lastChecked: r.last_checked, state: r.state, error: r.error, lease: r.lease, failures: r.failures }; }
  sourceSettings(id, { enabled, autoPublish, pollMinutes, context }, actor) {
    if (typeof enabled !== 'boolean' || typeof autoPublish !== 'boolean' || !Number.isInteger(pollMinutes) || pollMinutes < 5 || pollMinutes > 10080) throw Error('Choose valid source settings.');
    if (context !== undefined && (!context || typeof context !== 'object' || Array.isArray(context) || JSON.stringify(context).length > 20000)) throw Error('Choose valid source context.');
    this.db.prepare('UPDATE sources SET enabled=?,auto_publish=?,poll_minutes=?,context=COALESCE(?,context),stability_hash=NULL,stable_since=NULL WHERE id=?').run(enabled ? 1 : 0, autoPublish ? 1 : 0, pollMinutes, context === undefined ? null : JSON.stringify(context), id); this.log('source-settings', `Source settings updated by ${actor}.`);
  }
  requestCheck(id, now = new Date().toISOString()) { this.db.prepare("UPDATE sources SET next_check=?,manual_requested=1,state=CASE WHEN state='running' THEN state ELSE 'queued' END,error=NULL WHERE id=?").run(now, id); }
  claimSource(now = new Date().toISOString()) {
    return this.transaction(() => {
      const games = this.config().games;
      const row = this.db.prepare(`SELECT * FROM sources WHERE enabled=1 AND game IN (${games.map(() => '?').join(',')}) AND next_check<=? AND (lease IS NULL OR lease_until<?) AND NOT EXISTS(SELECT 1 FROM source_hosts h WHERE h.host=substr(url,9,instr(substr(url,9)||'/','/')-1) AND h.next_allowed>?) ORDER BY manual_requested DESC,CASE WHEN event_id IN (SELECT id FROM events WHERE json_extract(draft,'$.status')='ongoing' OR json_extract(draft,'$.startsOn')<=? AND (json_extract(draft,'$.endsOn')>=? OR json_extract(draft,'$.endsOn') IS NULL)) THEN 0 WHEN adapter LIKE 'inventory-%' THEN 1 ELSE 2 END,last_checked IS NOT NULL,next_check,id LIMIT 1`).get(...games, now, now, now, now.slice(0,10), now.slice(0,10));
      if (!row) return null;
      const lease = randomUUID(), until = new Date(Date.parse(now) + 15 * 60000).toISOString();
      this.db.prepare("UPDATE sources SET state='running',lease=?,lease_until=? WHERE id=?").run(lease, until, row.id);
      this.db.prepare('INSERT INTO source_hosts VALUES(?,?) ON CONFLICT(host) DO UPDATE SET next_allowed=excluded.next_allowed').run(new URL(row.url).hostname,new Date(Date.parse(now)+2500).toISOString());
      return { ...this.decodeSource(row), lease };
    });
  }
  stableSource(job, document, now = new Date().toISOString()) {
    const data = structuredClone(document); data.sources = data.sources.map(s => ({ ...s, checkedAt: '' })).sort((a,b)=>a.url.localeCompare(b.url)); data.liveUntil = null; data.evidence = [];
    if(data.lifecycle)data.lifecycle.observedAt='';
    for (const key of ['series','brMatches','teams','stages','statistics','teamStatistics','matchStandings','fixtures']) if (Array.isArray(data[key])) data[key].sort((a,b)=>a.id.localeCompare(b.id));
    const hash = createHash('sha256').update(stableJSON(data)).digest('hex');
    const old = this.db.prepare('SELECT stability_hash,stable_since FROM sources WHERE id=? AND lease=? AND lease_until>?').get(job.id, job.lease, now); if (!old) throw Error('The source lease expired.');
    const since = old.stability_hash === hash ? old.stable_since : now;
    this.db.prepare('UPDATE sources SET stability_hash=?,stable_since=? WHERE id=? AND lease=?').run(hash, since, job.id, job.lease);
    return old.stability_hash === hash && Date.parse(now) - Date.parse(since) >= this.config().minimumStableSeconds * 1000;
  }
  finishSource(job, { state = 'checked', error = null, now = new Date().toISOString() } = {}) {
    const failures = error ? job.failures + 1 : 0, delay = error ? Math.min(1440, job.pollMinutes * 2 ** Math.min(failures, 4)) : state==='stabilizing'?Math.min(job.pollMinutes,Math.max(5,Math.ceil(this.config().minimumStableSeconds/60))):job.pollMinutes;
    const next = new Date(Date.parse(now) + delay * 60000).toISOString();
    const result = this.db.prepare('UPDATE sources SET state=?,error=?,last_checked=?,next_check=?,lease=NULL,lease_until=NULL,manual_requested=0,failures=? WHERE id=? AND lease=? AND lease_until>?').run(state, error, now, next, failures, job.id, job.lease, now);
    if (!result.changes) throw Error('The source lease expired.');
    if (error && /HTTP (403|429)/.test(error)) this.db.prepare('INSERT INTO source_hosts VALUES(?,?) ON CONFLICT(host) DO UPDATE SET next_allowed=excluded.next_allowed').run(new URL(job.url).hostname,new Date(Date.parse(now)+3600000).toISOString());
    this.log('source-' + state, `${job.game}: ${new URL(job.url).hostname} — ${error ?? 'Source checked.'}`, now);
  }
  history(id) { return this.db.prepare('SELECT id,at,actor,action FROM history WHERE event_id=? ORDER BY id DESC LIMIT 40').all(id).map(r => ({ ...r })); }
  proposals(id, documents = true) { return this.db.prepare(`SELECT id,at,reason${documents ? ',document' : ''} FROM proposals WHERE event_id=? ORDER BY id DESC LIMIT 10`).all(id).map(r => ({ ...r, ...(documents ? { document: JSON.parse(r.document) } : {}) })); }
  proposal(id, proposalId) { const row = this.db.prepare('SELECT id,at,reason,document FROM proposals WHERE event_id=? AND id=?').get(id,proposalId); return row ? {...row,document:JSON.parse(row.document)} : null; }
  restore(id, historyId, revision, actor) { const row = this.db.prepare('SELECT document FROM history WHERE id=? AND event_id=?').get(historyId, id); if (!row) throw Error('Choose a recorded event revision.'); return this.write(JSON.parse(row.document), { actor, revision }); }
  propose(document, reason, now = new Date().toISOString()) {
    const errors = validateCompetition(document); if (errors.length) throw Error(errors.join(' '));
    const old = this.db.prepare('SELECT document FROM proposals WHERE event_id=? ORDER BY id DESC LIMIT 1').get(document.id);
    if (old && contentHash(JSON.parse(old.document)) === contentHash(document)) return;
    this.db.prepare('INSERT INTO proposals(event_id,at,reason,document) VALUES(?,?,?,?)').run(document.id, now, reason, JSON.stringify(document));
    this.db.prepare('DELETE FROM proposals WHERE event_id=? AND id NOT IN (SELECT id FROM proposals WHERE event_id=? ORDER BY id DESC LIMIT 10)').run(document.id, document.id);
  }
  acceptProposal(id, proposalId, revision, actor) { const row = this.db.prepare('SELECT document FROM proposals WHERE id=? AND event_id=?').get(proposalId, id); if (!row) throw Error('Choose a recorded source proposal.'); return this.write(JSON.parse(row.document), { actor, revision }); }
  linkDuplicate(id, targetId, revision, actor) {
    return this.transaction(() => {
      const old = this.record(id), target = this.record(targetId);
      if (!old || old.revision !== revision) throw Error('CONFLICT');
      if (!target || old.id === target.id || old.game !== target.game || target.draft.supersededBy || old.published) throw Error('Choose an unpublished duplicate and a different event in the same game.');
      const document = { ...old.draft, supersededBy: target.id };
      for (const raw of this.db.prepare('SELECT * FROM sources WHERE event_id=?').all(id)) {
        const row = this.decodeSource(raw); this.registerSource({ ...row, eventId: target.id, autoPublish: false });
        this.db.prepare('UPDATE sources SET enabled=0 WHERE id=?').run(row.id);
      }
      this.db.prepare('UPDATE events SET draft=?,locked=1,managed=0,revision=revision+1,reason=? WHERE id=?').run(JSON.stringify(document), `Duplicate linked to ${target.id}. Original draft and history retained.`, id);
      this.db.prepare('INSERT INTO history(event_id,at,actor,action,document) VALUES(?,?,?,?,?)').run(id,new Date().toISOString(),actor,'link-duplicate',JSON.stringify(old.draft));
      return this.record(id);
    });
  }
  eventIndex(game) {
    return this.db.prepare("SELECT id,game,json_extract(draft,'$.name') name,json_extract(draft,'$.startsOn') startsOn,json_extract(draft,'$.legacyId') legacyId,json_extract(draft,'$.sources') sources FROM events WHERE game=? AND json_extract(draft,'$.supersededBy') IS NULL").all(game).map(r => ({ ...r, sources: JSON.parse(r.sources) }));
  }
  competitionSummaries(games) {
    if (!games.length) return [];
    return this.db.prepare(`
      SELECT id, game, json_extract(draft, '$.name') AS name, json_extract(draft, '$.startsOn') AS startsOn,
             json_extract(draft, '$.endsOn') AS endsOn, json_extract(draft, '$.status') AS status,
             json_extract(draft, '$.organizer') AS organizer, json_extract(draft, '$.legacyId') AS legacyId,
             json_extract(draft, '$.media.bannerSrc') AS bannerSrc, json_extract(draft, '$.media.bannerCredit') AS bannerCredit,
             json_extract(draft, '$.media.logoSrc') AS logoSrc,
             json_extract(draft, '$.coverage') AS coverage, published IS NOT NULL AS published,
             checked_at AS checkedAt, coalesce(json_array_length(draft, '$.brMatches'), 0)
             + coalesce(json_array_length(draft, '$.series'), 0) AS matchCount
      FROM events WHERE game IN (${games.map(() => '?').join(',')})
             AND json_extract(draft, '$.supersededBy') IS NULL
      ORDER BY checked_at DESC, id
    `).all(...games).map(row => ({ ...row, published: Boolean(row.published) }));
  }
  snapshot(games = Object.keys(gameProfiles), now = new Date().toISOString(), summaries = false) {
    const config = this.config(), p = games.map(() => '?').join(',');
    if (!games.length) throw Error('No game access.');
    const records = this.db.prepare(`SELECT ${summaries ? "id,game,revision,json_remove(draft,'$.teams','$.series','$.brMatches','$.standings','$.statistics','$.teamStatistics','$.matchStandings','$.fixtures','$.stages') draft,published IS NOT NULL has_published,checked_at,published_at,locked,managed,reason,json_array_length(draft,'$.teams') team_count,json_array_length(draft,'$.brMatches') br_count,json_array_length(draft,'$.series') series_count,json_array_length(draft,'$.statistics') stat_count" : '*'} FROM events WHERE game IN (${p}) AND json_extract(draft,'$.supersededBy') IS NULL ORDER BY checked_at DESC`).all(...games).map(r => {
      if (!summaries) return this.decode(r);
      const draft = { ...JSON.parse(r.draft), teams: [], series: [], brMatches: [], standings: [], statistics: [], teamStatistics: [], matchStandings: [], fixtures: [], stages: [] };
      return { id: r.id, game: r.game, revision: r.revision, draft, published: r.has_published ? draft : null, checkedAt: r.checked_at, publishedAt: r.published_at, locked: Boolean(r.locked), managed: Boolean(r.managed), reason: r.reason, counts: { teams: r.team_count, matches: r.br_count + r.series_count, statistics: r.stat_count } };
    });
    return { config, records,
      jobs: this.db.prepare(`SELECT game,period,state,count,checked_at checkedAt,error FROM jobs WHERE game IN (${p}) ORDER BY period DESC,game`).all(...games).map(r => ({ ...r })),
      usage: this.usage(games, now),
      runs: this.db.prepare('SELECT at,action,message FROM logs ORDER BY id DESC LIMIT 40').all().map(r => ({ ...r })),
      sources: this.db.prepare(`SELECT * FROM sources WHERE game IN (${p}) ORDER BY next_check`).all(...games).map(r => { const decoded = this.decodeSource(r); delete decoded.lease; return decoded; }),
      worker: { checkedAt: this.db.prepare("SELECT value FROM meta WHERE key='worker'").get()?.value ?? null, nextScan: nextScan(now, config.slots), pending: this.db.prepare("SELECT count(*) n FROM jobs WHERE state='queued'").get().n } };
  }
  usage(games = Object.keys(gameProfiles), now = new Date().toISOString()) {
    return this.db.prepare(`SELECT kind,count(*) calls,SUM(estimated_usd) estimatedUSD,SUM(input_tokens) inputTokens,SUM(output_tokens) outputTokens FROM usage WHERE day=? AND game IN (${games.map(() => '?').join(',')}) GROUP BY kind`).all(now.slice(0, 10), ...games).map(r => ({ ...r }));
  }
  heartbeat(now = new Date().toISOString()) { this.db.prepare("INSERT INTO meta VALUES('worker',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(now); }
  publishedRecord(id, game) {
    const row = this.db.prepare('SELECT id,game,published,published_at FROM events WHERE id=? AND game=? AND published IS NOT NULL').get(id, game);
    if (!row) return null;
    const document = JSON.parse(row.published);document.lifecycle={...document.lifecycle,...competitionLifecycle(document)};
    return { id: row.id, game: row.game, published: document, publishedAt: row.published_at, checkedAt: document.sources.map(s => s.checkedAt).sort().at(-1) ?? row.published_at };
  }
  publishedFeeds(game,now=new Date().toISOString(),project=competitionFeedDocument){
    return this.db.prepare("SELECT id,game,published,published_at FROM events WHERE game=? AND published IS NOT NULL AND json_extract(published,'$.supersededBy') IS NULL AND (json_extract(published,'$.status')='ongoing' OR json_extract(published,'$.endsOn')>=? OR json_extract(published,'$.endsOn') IS NULL OR json_extract(published,'$.liveFeed.completedUntil') IS NOT NULL)").all(game,new Date(Date.parse(now)-2*86400000).toISOString().slice(0,10)).flatMap(r=>{const d=JSON.parse(r.published);if(!competitionLifecycle(d,now).feedVisible)return [];return [{id:r.id,game:r.game,published:project(d,now),publishedAt:r.published_at,checkedAt:d.sources.map(s=>s.checkedAt).sort().at(-1)??r.published_at}];});
  }
  publicationSignature(game){return this.db.prepare('SELECT id,published_at FROM events WHERE game=? AND published IS NOT NULL ORDER BY id').all(game).map(r=>r.id+':'+r.published_at).join('|');}
  published(summaries = false, game, includePodium = false) {
    const summary = "json_remove(published,'$.series','$.brMatches','$.statistics','$.teamStatistics','$.matchStandings','$.fixtures','$.evidence')";
    return this.db.prepare(`SELECT id,game,${summaries ? includePodium ? summary : `json_remove(${summary},'$.teams','$.standings','$.stages')` : 'published'} published,published_at,
      ${summaries ? "json_array_length(published,'$.teams')" : "NULL"} team_count
      FROM events WHERE published IS NOT NULL ${game ? 'AND game=?' : ''} ORDER BY published_at DESC`).all(...(game ? [game] : [])).map(r => {
      const document = JSON.parse(r.published);
      document.lifecycle={...document.lifecycle,...competitionLifecycle(document)};
      return { id: r.id, game: r.game, published: document, publishedAt: r.published_at, checkedAt: document.sources.map(s => s.checkedAt).sort().at(-1) ?? r.published_at, ...(r.team_count != null && { teamCount: r.team_count }) };
    });
  }
}
