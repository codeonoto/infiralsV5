"use client";

import { useEffect, useState } from "react";
import { ArrowClockwiseIcon, LockIcon } from "@phosphor-icons/react";
import { esportsGames, type GameId } from "@/lib/esports/types";
import type { AutomationSnapshot, AutomationSource, Competition, CompetitionHistory, CompetitionProposal, CompetitionRecord } from "@/lib/esports/competition";
import { esportsHref } from "@/lib/esports/section-navigation";
import { CompetitionRecordView } from "../competition-record";
import s from "./studio.module.css";
import a from "./studio-automation.module.css";

const time = (value: string | null) => value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) + " IST" : "Not checked yet";
const endpoint = "/api/admin/esports/automation";

export function StudioAutomation({ game, administrator, onDirty, initialData }: { game: GameId; administrator: boolean; onDirty: (dirty: boolean) => void; initialData?: AutomationSnapshot }) {
  const [data, setData] = useState<AutomationSnapshot | null>(initialData ?? null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [editing, setEditing] = useState<CompetitionRecord | null>(null), [json, setJson] = useState(""), [dirty, setDirty] = useState(false), [settingsDirty, setSettingsDirty] = useState(false), [filter, setFilter] = useState(""), [showPreview, setShowPreview] = useState(false);
  const [history, setHistory] = useState<CompetitionHistory[]>([]), [proposals, setProposals] = useState<CompetitionProposal[]>([]);
  useEffect(() => { onDirty(dirty || settingsDirty); return () => onDirty(false); }, [dirty, settingsDirty, onDirty]);
  async function reload(signal?: AbortSignal) {
    const response = await fetch(`${endpoint}?game=${game}`, { signal }), result = await response.json();
    if (!response.ok) throw Error(result.error); setData(result); return result as AutomationSnapshot;
  }
  useEffect(() => {
    if (initialData) return;
    const controller = new AbortController();
    fetch(`${endpoint}?game=${game}`, { signal: controller.signal }).then(async r => { const result = await r.json(); if (!r.ok) throw Error(result.error); if (!controller.signal.aborted) { setData(result); setEditing(null); setJson(""); setHistory([]); setProposals([]); } }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [initialData, game]);
  function open(record: CompetitionRecord) { setEditing(structuredClone(record)); setJson(JSON.stringify(record.draft, null, 2)); setDirty(false); setError(""); }
  async function loadRecord(id: string) {
    const r = await fetch(`${endpoint}?game=${game}&id=${encodeURIComponent(id)}`), result = await r.json(); if (!r.ok) throw Error(result.error);
    open(result.record); setHistory(result.history); setProposals(result.proposals);
  }
  async function loadProposal(id: number) {
    if (!editing) return;
    setBusy(true); setError("");
    try { const r = await fetch(`${endpoint}?game=${game}&id=${encodeURIComponent(editing.id)}&proposal=${id}`), result = await r.json(); if (!r.ok || !result.proposal) throw Error(result.error ?? "This proposal is unavailable. Refresh the event."); setProposals(old => old.map(p => p.id === id ? result.proposal : p)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load the source proposal."); } finally { setBusy(false); }
  }
  async function select(record: CompetitionRecord) {
    if (dirty || settingsDirty) { setError("Save or discard your edits before opening another event."); return; }
    if (initialData) { open(record); return; }
    setBusy(true); try { await loadRecord(record.id); } catch (e) { setError(e instanceof Error ? e.message : "Could not load this event."); } finally { setBusy(false); }
  }
  async function action(body: object, success: string) {
    if (initialData) { setError("This is a read-only snapshot. Open Esports Studio to save changes."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), result = await response.json();
      if (!response.ok) throw Error(result.error);
      await reload(); setDirty(false); setSettingsDirty(false); setMessage(success);
      if (result.record) await loadRecord(result.record.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the update."); } finally { setBusy(false); }
  }
  let draft: Competition | null = null; try { draft = JSON.parse(json); } catch { /* Keep the last saved draft while advanced JSON is incomplete. */ }
  function patch<K extends keyof Competition>(key: K, value: Competition[K]) { if (!draft) return; setJson(JSON.stringify({ ...draft, [key]: value }, null, 2)); setDirty(true); }
  function save(publish: boolean) {
    if (!editing || !draft) { setError("Fix the event JSON before saving."); return; }
    if (settingsDirty) { setError("Save or discard schedule settings first."); return; }
    void action({ action: publish ? "publish" : "save", id: editing.id, revision: editing.revision, document: draft }, publish ? "Reviewed event published. Use Resume automation to allow future source updates." : "Draft saved. Future source changes will be kept as review proposals.");
  }
  const blocked = busy || dirty || settingsDirty;
  const records = data?.records.filter(r => r.game === game && r.draft.name.toLowerCase().includes(filter.toLowerCase())) ?? [], jobs = data?.jobs.filter(j => j.game === game) ?? [];
  const total = data?.usage.reduce((n, u) => n + u.estimatedUSD, 0) ?? 0;
  const sources = data?.sources ?? [], eventSources = sources.filter(v => v.eventId === editing?.id);
  async function uploadImage(file:File,field:'logoSrc'|'bannerSrc'|'light'|'dark'|'team',teamId?:string){
    if(!editing||blocked||initialData)return;
    setBusy(true);setError('');
    try{const form=new FormData();form.set('image',file);const response=await fetch(`/api/admin/esports/media?event=${encodeURIComponent(editing.id)}&game=${game}`,{method:'POST',body:form}),result=await response.json();if(!response.ok)throw Error(result.error);
      const media={...editing.draft.media};
      if(field==='team'&&teamId)media.teamLogos={...media.teamLogos,[teamId]:result.src};
      else if(field==='light'||field==='dark')media.logoVariants={light:media.logoVariants?.light??media.logoSrc??result.src,dark:media.logoVariants?.dark??media.logoSrc??result.src,[field]:result.src};
      else if(field==='logoSrc'||field==='bannerSrc')media[field]=result.src;
      await action({action:'media',id:editing.id,revision:editing.revision,media},'Image saved. Automatic source updates remain enabled.');
    }catch(e){setError(e instanceof Error?e.message:'Image upload failed.');}finally{setBusy(false);}
  }
  return <section className={a.workspace} aria-label="Esports automation">
    <header className={a.heading}><div><h2>Automation & 2026 coverage</h2><p>Check sources, review event data and control what reaches the esports pages.</p></div><button type="button" disabled={blocked} onClick={() => { setBusy(true); reload().catch(e => setError(e.message)).finally(() => setBusy(false)); }}><ArrowClockwiseIcon size={16} aria-hidden="true"/>Refresh status</button></header>
    {error && <p role="alert" className={a.error}>{error}</p>}{message && <p role="status">{message}</p>}
    {!data ? <p role="status">{error ? "Automation could not load. Retry Refresh status." : "Loading automation…"}</p> : <>
      <div className={a.summary}><p><strong>{data.config.enabled ? "Scheduled scans enabled" : "Scheduled scans paused"}</strong><span>Worker last seen: {time(data.worker.checkedAt)}</span></p><p><strong>{data.config.slots.join(" / ")} IST</strong><span>Next discovery slot: {time(data.worker.nextScan)}</span></p><p><strong>${total.toFixed(4)} estimated today</strong><span>UTC budget day. Reservations are included; provider billing may differ.</span></p></div>
      <div className={a.usage} aria-label="Recorded usage">{["direct", "search", "fetch", "model"].map(kind => { const u = data.usage.find(v => v.kind === kind); return <span key={kind}>{kind === "direct" ? "Source reads" : kind}: {u?.calls ?? 0}{kind === "model" ? ` · ${((u?.inputTokens ?? 0) + (u?.outputTokens ?? 0)).toLocaleString()} tokens` : " calls"}</span>; })}</div>
      {administrator && <details className={a.settings}><summary>Schedule, publishing and daily limits</summary><form key={JSON.stringify(data.config)} onChange={() => setSettingsDirty(true)} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void action({ action: "configure", config: { ...data.config, enabled: f.has("enabled"), automaticMode: f.has("automatic"), autoPublishCalendar: f.has("calendar"), autoPublishResults: f.has("results"), slots: String(f.get("slots")).split(",").map(v => v.trim()), games: f.getAll("game"), maxSearch: Number(f.get("search")), maxFetch: Number(f.get("fetch")), maxModel: Number(f.get("model")), maxDirect: Number(f.get("direct")), maxUSD: Number(f.get("usd")), minimumStableSeconds: Number(f.get("stable")) } }, "Automation settings saved."); }}>
        <label className={s.check}><input name="enabled" type="checkbox" defaultChecked={data.config.enabled}/>Enable scheduled source checks and discovery</label>
        <label>Scan times in IST, separated by commas<input name="slots" defaultValue={data.config.slots.join(", ")} required pattern="[0-9:, ]+"/></label>
        <div className={a.gameChecks}>{esportsGames.map(g => <label className={s.check} key={g.id}><input type="checkbox" name="game" value={g.id} defaultChecked={data.config.games.includes(g.id)}/>{g.label}</label>)}</div>
        <div className={a.fields}>{[["search", "Search requests", data.config.maxSearch, 1, 500], ["fetch", "AI page fetches", data.config.maxFetch, 1, 500], ["model", "AI requests", data.config.maxModel, 1, 500], ["direct", "Direct source reads", data.config.maxDirect, 1, 5000], ["usd", "Estimated USD ceiling", data.config.maxUSD, .01, 25], ["stable", "Result stability (seconds)", data.config.minimumStableSeconds, 60, 86400]].map(([name, label, value, min, max]) => <label key={name}>{label}<input name={String(name)} type="number" min={Number(min)} max={Number(max)} step={name === "usd" ? .01 : 1} defaultValue={value} required/></label>)}</div>
        <label className={s.check}><input name="calendar" type="checkbox" defaultChecked={data.config.autoPublishCalendar}/>Publish source-verified calendar records</label>
        <label className={s.check}><input name="results" type="checkbox" defaultChecked={data.config.autoPublishResults}/>Allow stable result updates from sources enabled for publishing</label>
        <label className={s.check}><input name="automatic" type="checkbox" defaultChecked={data.config.automaticMode}/>Automatically publish stable source corrections and event details</label><p>Each source also needs publishing enabled below. Invalid or ambiguous data stays unpublished. Editor locks and manual data changes remain protected. Images are managed separately.</p>
        <div className={a.actions}><button type="submit" disabled={busy || dirty}>Save settings</button><button type="reset" disabled={busy} onClick={() => setSettingsDirty(false)}>Discard settings</button></div>
      </form></details>}
      <section className={a.coverage}><header className={a.heading}><h3>2026 backfill</h3>{administrator && <div className={a.actions}><button type="button" disabled={blocked} onClick={() => void action({ action: "backfill" }, "January–December and source inventories queued.")}>Queue January–December</button><button type="button" disabled={blocked} onClick={() => void action({ action: "scan" }, "Source checks queued. The worker will process them within the daily limits.")}>Check sources now</button><button type="button" disabled={blocked} onClick={() => void action({ action: "retry" }, "Held source checks queued.")}>Retry held checks</button></div>}</header><p>Scanned months can still have missing events. Counts below are source-backed candidates, not a completeness guarantee.</p><div className={a.months}>{Array.from({ length: 12 }, (_, i) => { const period = `2026-${String(i + 1).padStart(2, "0")}`, job = jobs.find(j => j.period === period); return <div key={period}><strong>{new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(`${period}-15`))}</strong><span>{job?.state ?? "Not queued"}</span><small>{job?.count ?? 0} candidates</small>{job?.error && <small>{job.error}</small>}</div>; })}</div></section>
      <details className={a.settings}><summary>Inventory sources · {sources.filter(v => !v.eventId).length} registered</summary>{sources.filter(v => !v.eventId).map(v => <SourceControl key={v.id} source={v} disabled={blocked || !administrator} action={action}/>)}</details>
      <div className={a.desk}><section><h3>{esportsGames.find(g => g.id === game)?.label} events</h3><label>Find an event<input value={filter} onChange={e => setFilter(e.target.value)} type="search"/></label>{!records.length && <p>No matching events. Queue the backfill or clear the event filter.</p>}<div className={a.eventList}>{records.map(r => <button type="button" key={r.id} aria-pressed={editing?.id === r.id} disabled={busy} onClick={() => void select(r)}><strong>{r.draft.name}</strong><span>{r.draft.startsOn ?? "Dates pending"} · {r.draft.coverage}{r.locked ? " · Locked" : ""}</span><small>{r.published ? "Published" : "Private draft"} · {r.counts?.matches ?? r.draft.brMatches.length + r.draft.series.length} matches</small><small>Checked {time(r.checkedAt)}</small></button>)}</div></section>
      {editing && editing.game === game && <section className={a.editor}>
        <header className={a.heading}><h3>{editing.draft.name}</h3><button type="button" disabled={blocked} onClick={() => void action({ action: "lock", id: editing.id, revision: editing.revision, locked: !editing.locked }, editing.locked ? "Automation lock removed." : "Event locked against automation.")}><LockIcon size={16} aria-hidden="true"/>{editing.locked ? "Unlock" : "Lock automation"}</button></header>
        <details><summary>Manual images</summary><p>Upload event and team artwork here. Image updates keep score collection and publishing enabled.</p><div className={a.fields}>{(['logoSrc','bannerSrc','light','dark'] as const).map(field=><label key={field}>{({logoSrc:'Event logo',bannerSrc:'Event banner',light:'Logo for light theme',dark:'Logo for dark theme'})[field]}<input type='file' accept='image/png,image/jpeg,image/webp' disabled={blocked||Boolean(initialData)} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,field);e.target.value='';}}/></label>)}</div><div className={a.fields}>{editing.draft.teams.map(t=><label key={t.id}>{t.name} logo<input type='file' accept='image/png,image/jpeg,image/webp' disabled={blocked||Boolean(initialData)} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,'team',t.id);e.target.value='';}}/></label>)}</div></details>
        <p>{editing.reason ?? "Review the sources and coverage before publishing."}</p><p>{editing.managed ? "Source updates enabled for this draft." : "Manual edits protected. Source updates enter proposals."}</p>
        {editing.draft.legacyId && <p>This mirrors an existing detailed event. Publishing here makes this record the public event page. Reconcile duplicate stages and matches first; the original Studio data is retained.</p>}
        {draft && <div className={a.fields}><label>Event name<input value={draft.name} onChange={e => patch("name", e.target.value)}/></label><label>Status<select value={draft.status} onChange={e => patch("status", e.target.value as Competition["status"])}>{["unverified", "upcoming", "ongoing", "completed", "cancelled"].map(v => <option key={v}>{v}</option>)}</select></label><label>Start date<input type="date" value={draft.startsOn ?? ""} onChange={e => patch("startsOn", e.target.value || null)}/></label><label>End date<input type="date" value={draft.endsOn ?? ""} onChange={e => patch("endsOn", e.target.value || null)}/></label><label>Organizer<input value={draft.organizer ?? ""} onChange={e => patch("organizer", e.target.value || null)}/></label><label>Venue<input value={draft.venue ?? ""} onChange={e => patch("venue", e.target.value || null)}/></label><label>Prize pool<input value={draft.prizePool ?? ""} onChange={e => patch("prizePool", e.target.value || null)}/></label></div>}
        <div className={a.actions}><button type="button" disabled={busy} onClick={() => save(false)}>Save draft</button><button type="button" className={s.primary} disabled={busy} onClick={() => save(true)}>Publish reviewed data</button><button type="button" disabled={busy || !dirty} onClick={() => open(editing)}>Discard edits</button><button type="button" disabled={blocked || editing.managed && !editing.locked} onClick={() => void action({ action: "resume", id: editing.id, revision: editing.revision }, "Automation resumed. Per-source publishing settings still apply.")}>Resume automation</button>{editing.published && <button type="button" disabled={blocked} onClick={() => void action({ action: "unpublish", id: editing.id, revision: editing.revision }, "Event unpublished and locked. The draft is retained.")}>Unpublish & lock</button>}{editing.published && <a href={esportsHref(game, `events/${editing.id}`)} target="_blank" rel="noopener noreferrer">Open public event</a>}</div>
        <details><summary>Source evidence</summary>{editing.draft.evidence.map((e, i) => <blockquote key={i}><strong>{e.field}</strong><p>{e.quote}</p><a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">{new URL(e.sourceUrl).hostname}</a></blockquote>)}</details>
        <details><summary>Event sources · {eventSources.length}</summary>{eventSources.map(v => <SourceControl key={v.id} source={v} disabled={blocked} action={action}/>)}<form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); try { void action({ action: "source-register", source: { eventId: editing.id, game, url: f.get("url"), adapter: f.get("adapter"), context: JSON.parse(String(f.get("context") || "{}")), pollMinutes: Number(f.get("minutes")) } }, "Source registered. Its next worker check is queued."); } catch { setError("Source context must be valid JSON."); } }}><label>Source URL<input type="url" name="url" required placeholder="https://"/></label><label>Reader<select name="adapter">{["ai", "pubg", "pubgm", "riot", "blast", "garena", "codm", "esportsamaze"].map(v => <option key={v}>{v}</option>)}</select></label><label>Check interval in minutes<input name="minutes" type="number" min="5" max="10080" defaultValue="180" required/></label><label>Reader context (event IDs or official format rules)<textarea name="context" defaultValue="{}" rows={3}/></label><button disabled={blocked}>Register source</button></form></details>
        <details><summary>Source proposals · {proposals.length}</summary>{proposals.map(p => <div key={p.id}><p>{time(p.at)} · {p.reason}</p>{p.document ? <details><summary>Review proposed data</summary><CompetitionRecordView event={p.document} checkedAt={p.at} preview/></details> : <button type="button" disabled={blocked} onClick={() => void loadProposal(p.id)}>Load proposed data</button>}<button type="button" disabled={blocked || !p.document} onClick={() => void action({ action: "accept-proposal", id: editing.id, revision: editing.revision, proposalId: p.id }, "Source proposal accepted as a protected draft. Review before publishing.")}>Accept as draft</button></div>)}{!proposals.length && <p>No source proposals are waiting.</p>}</details>
        <details><summary>Revision history · {history.length}</summary>{history.map(h => <p key={h.id}>{time(h.at)} · {h.action} <button type="button" disabled={blocked} onClick={() => void action({ action: "restore", id: editing.id, revision: editing.revision, historyId: h.id }, "Revision restored as a draft. The public version is unchanged.")}>Restore as draft</button></p>)}</details>
        {!editing.published && <details><summary>Link a duplicate event</summary><form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void action({ action: "link-duplicate", id: editing.id, revision: editing.revision, targetId: f.get("target") }, "Duplicate linked. Its original draft and history are retained."); }}><label>Canonical event<select name="target" required><option value="">Choose the matching event</option>{data.records.filter(r => r.id !== editing.id && r.game === game).map(r => <option key={r.id} value={r.id}>{r.draft.name} · {r.draft.startsOn ?? "Dates pending"}</option>)}</select></label><p>Sources move to the chosen event with automatic publishing off. The duplicate remains in revision history.</p><button disabled={blocked}>Link duplicate</button></form></details>}
        <details><summary>Advanced game data</summary><label>Event JSON<textarea value={json} spellCheck={false} rows={20} onChange={e => { setJson(e.target.value); setDirty(true); }}/></label><p>BR scorecards require actual finishing placements. Tactical games use series and maps. CODM maps require Hardpoint, Search and Destroy or Control. Unknown values stay null.</p></details>
        <button type="button" disabled={!draft} onClick={() => setShowPreview(!showPreview)}>{showPreview ? "Hide" : "Show"} game-specific preview</button>{showPreview && draft && <CompetitionRecordView key={editing.id} event={draft} checkedAt={editing.checkedAt} preview/>}
      </section>}</div>
      {administrator && <details className={a.activity}><summary>Recent worker activity</summary>{data.runs.length ? data.runs.map((r, i) => <p key={i}><time>{time(r.at)}</time> · {r.message}</p>) : <p>No worker activity recorded yet.</p>}</details>}
    </>}
  </section>;
}

function SourceControl({ source, disabled, action }: { source: AutomationSource; disabled: boolean; action: (body: object, message: string) => Promise<void> }) {
  const [error, setError] = useState("");
  return <div className={a.source}>
    <a href={source.url} target="_blank" rel="noopener noreferrer">{new URL(source.url).hostname} · {source.adapter}</a>
    <p>{source.state} · Last checked {time(source.lastChecked)} · Next check {time(source.nextCheck)}</p>{source.error && <p>{source.error}</p>}
    <form key={`${source.id}-${source.enabled}-${source.autoPublish}-${source.pollMinutes}-${JSON.stringify(source.context)}`} onSubmit={e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      try { const context = JSON.parse(String(f.get("context"))); setError(""); void action({ action: "source-settings", sourceId: source.id, settings: { enabled: f.has("enabled"), autoPublish: f.has("publish"), pollMinutes: Number(f.get("minutes")), context } }, "Source settings saved. Result stability will be checked again."); }
      catch { setError("Source context must be valid JSON."); }
    }}>
      <div className={a.actions}><label className={s.check}><input name="enabled" type="checkbox" defaultChecked={source.enabled} disabled={disabled}/>Enabled</label><label className={s.check}><input name="publish" type="checkbox" defaultChecked={source.autoPublish} disabled={disabled || source.adapter.startsWith("inventory-")}/>Allow result publishing</label><label>Minutes between checks<input name="minutes" type="number" min="5" max="10080" required defaultValue={source.pollMinutes} disabled={disabled}/></label><button disabled={disabled}>Save source</button><button type="button" disabled={disabled || !source.enabled} onClick={() => void action({ action: "source-check", sourceId: source.id }, "Source check queued for the worker.")}>Check now</button></div>
      <details><summary>Reader context and confirmed format rules</summary><label>Context JSON<textarea name="context" defaultValue={JSON.stringify(source.context, null, 2)} rows={5} disabled={disabled}/></label><p>For Riot brackets, bestOfByCell maps the exact source round name to its official best-of value. Keep the rulebook URL in the event evidence.</p></details>{error && <p role="alert">{error}</p>}
    </form>
  </div>;
}
