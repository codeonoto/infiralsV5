"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Competition, PublishedCompetition } from "@/lib/esports/competition";
import { esportsHref } from "@/lib/esports/section-navigation";
import { esportsGames, type GameId } from "@/lib/esports/types";
import s from "./competition-record.module.css";
import { EventLogo } from './event-logo';

const statusLabel = (event: Competition) => event.lifecycle?.phase === 'schedule-ended' ? 'Event window ended · final results pending' : event.lifecycle?.phase === 'ongoing' ? 'Event in progress' : event.coverage === "calendar" ? "Calendar record" : event.status === "unverified" ? "Status awaiting verification" : event.status[0].toUpperCase() + event.status.slice(1);
const stamp = (v: string) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(v)) + " IST";
const display = (v: unknown): ReactNode => v === null || v === undefined ? "—" : typeof v === "number" ? v.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : String(v);
export function CompetitionList({ records, game, ongoing = false }: { records: PublishedCompetition[]; game: GameId; ongoing?: boolean }) {
  const [month, setMonth] = useState("");
  const events = records.flatMap(r => r.published && r.game === game ? [r.published] : []).filter(e => (!ongoing || e.lifecycle?.phase === "ongoing") && (!month || e.startsOn?.slice(5, 7) === month)).sort((a, b) => (b.startsOn ?? "").localeCompare(a.startsOn ?? ""));
  if (!records.some(r => r.game === game)) return null;
  return <section className={s.catalog} aria-label="Source-backed event records"><header><h2>2026 event records</h2><p>Each event shows its available data and the coverage still needed.</p><label>Starting month<select value={month} onChange={e => setMonth(e.target.value)}><option value="">All months</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, "0")}>{new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, i, 15)))}</option>)}</select></label></header>{!events.length && <p>No published events match this view.</p>}<div className={s.list}>{events.map(e => <Link href={esportsHref(game, `events/${e.id}`)} key={e.id}><span>{e.startsOn ?? "2026 · Dates pending"}{e.endsOn ? ` to ${e.endsOn}` : ""}</span><h3>{e.name}</h3><span>{statusLabel(e)} · {e.coverage} coverage</span></Link>)}</div></section>;
}

function Table({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  return <div className={s.table}><table><caption>{caption}</caption><thead><tr>{columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table></div>;
}
function PagedTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  const [page, setPage] = useState(0), count = Math.max(1, Math.ceil(rows.length / 40)), active = Math.min(page, count - 1);
  return <><Table caption={caption} columns={columns} rows={rows.slice(active * 40, active * 40 + 40)}/>{count > 1 && <div className={s.controls}><button type="button" disabled={!active} onClick={() => setPage(active - 1)}>Previous rows</button><span aria-live="polite">Page {active + 1} of {count}</span><button type="button" disabled={active + 1 === count} onClick={() => setPage(active + 1)}>Next rows</button></div>}</>;
}

export function CompetitionRecordView({ event, checkedAt, preview = false }: { event: Competition; checkedAt: string; preview?: boolean }) {
  const [tab, setTab] = useState("overview"), [stage, setStage] = useState(""), [matchId, setMatchId] = useState(""), [statsTeam, setStatsTeam] = useState("");
  const router = useRouter();
  useEffect(() => {
    if (preview || event.lifecycle?.phase !== "ongoing") return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 60000);
    return () => window.clearInterval(timer);
  }, [preview, event.lifecycle?.phase, router]);
  const team = (id: string | null) => id === null ? "TBD" : event.teams.find(t => t.id === id)?.name ?? id;
  const stageName = (id: string) => event.stages.find(t => t.id === id)?.name ?? id;
  const game = esportsGames.find(g => g.id === event.game)!;
  const selected = (id: string) => !stage || id === stage;
  const br = event.brMatches.filter(m => selected(m.stageId)), boards = (event.matchStandings ?? []).filter(m => selected(m.stageId));
  const chosen = br.find(m => m.id === matchId) ?? br[0], board = boards.find(m => m.id === matchId) ?? boards[0];
  const stats = (event.statistics ?? []).filter(p => selected(p.stageId) && (!statsTeam || p.teamId === statsTeam));
  const metrics = [...new Set(stats.flatMap(p => Object.keys(p.metrics)))];
  return <article className={s.record}>
    {!preview && <Link href={esportsHref(event.game, "events")}>Back to {game.label} events</Link>}
    <header>{event.media?.logoSrc&&<EventLogo src={event.media.logoSrc} variants={event.media.logoVariants} width={180} height={120}/>}<h1>{event.name}</h1><p>{event.startsOn ?? "2026 · Dates awaiting confirmation"}{event.endsOn ? ` to ${event.endsOn}` : ""}</p><p>{statusLabel(event)} · {event.coverage} coverage · Sources checked {stamp(checkedAt)}</p></header>
    {event.media?.bannerSrc&&<EventLogo src={event.media.bannerSrc} alt={event.name} width={1200} height={400} style={{width:'100%',height:'auto'}}/>}
    {(event.broadcasts??[]).length>0&&<section><h2>Broadcasts</h2><div className={s.controls}>{event.broadcasts!.map(b=><a key={b.id} href={b.url} target='_blank' rel='noopener noreferrer'>{b.title}{b.kind==='recording'?' · Recording':''}</a>)}</div></section>}
    <nav className={s.controls} aria-label="Event sections">{[["overview", "Overview"], ["schedule", "Schedule"], ["results", "Results"], ["teams", "Teams & rosters"], ["statistics", "Statistics"]].map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</nav>
    {tab !== "overview" && <div className={s.controls}><label>Stage<select value={stage} onChange={e => { setStage(e.target.value); setMatchId(""); }}><option value="">All stages</option>{event.stages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label></div>}
    {tab === "overview" && <>
      {event.missing.length > 0 && <aside className={s.pending}><h2>Coverage still needed</h2><ul>{event.missing.map((m, i) => <li key={i}>{m}</li>)}</ul></aside>}
      <dl className={s.facts}><div><dt>Game</dt><dd>{game.label}</dd></div><div><dt>Format</dt><dd>{event.format === "battle-royale" ? "Battle royale" : event.format === "codm" ? "Mode-based series" : "Tactical series"}</dd></div>{event.organizer && <div><dt>Organizer</dt><dd>{event.organizer}</dd></div>}{event.venue && <div><dt>Venue</dt><dd>{event.venue}</dd></div>}{event.prizePool && <div><dt>Prize pool</dt><dd>{event.prizePool}</dd></div>}</dl>
      <section><h2>Stages and format</h2>{event.stages.length ? event.stages.map(v => <div className={s.match} key={v.id}><h3>{v.name}</h3><p>{v.format}</p>{v.rules.length > 0 && <ul>{v.rules.map((r, i) => <li key={i}>{r}</li>)}</ul>}</div>) : <p>The source has not confirmed the stages.</p>}</section>
      {event.awards.length > 0 && <section><h2>Awards</h2>{event.awards.map((a, i) => <p key={i}>{a.title}: {a.recipient} · <Source url={a.sourceUrl}/></p>)}</section>}
      <section><h2>Sources</h2><ul>{event.sources.map(v => <li key={v.url}><a href={v.url} target="_blank" rel="noopener noreferrer">{v.label}</a> · {stamp(v.checkedAt)}</li>)}</ul></section>
    </>}
    {tab === "schedule" && <section><h2>Published schedule</h2>{(event.fixtures ?? []).filter(f => selected(f.stageId)).map(f => <div className={s.match} key={f.id}><h3>{f.label}</h3><p>{f.startsAt ? stamp(f.startsAt) : "Time awaiting confirmation"}</p><div className={s.controls}><Source url={f.sourceUrl}/>{f.broadcastUrl && <a href={f.broadcastUrl} target="_blank" rel="noopener noreferrer">Broadcast</a>}{f.resultImageUrl && <a href={f.resultImageUrl} target="_blank" rel="noopener noreferrer">Source result graphic</a>}{f.teamListImageUrl && <a href={f.teamListImageUrl} target="_blank" rel="noopener noreferrer">Source team list</a>}</div></div>)}{event.series.filter(m => selected(m.stageId)).length > 0 && <PagedTable caption="Series start times" columns={["Stage", "Teams", "Starts", "Format", "Status"]} rows={event.series.filter(m => selected(m.stageId)).map(m => [stageName(m.stageId), `${team(m.teamIds[0])} vs ${team(m.teamIds[1])}`, m.startsAt ? stamp(m.startsAt) : "TBD", m.bestOf ? `BO${m.bestOf}` : "TBD", m.status])}/>}<p>Only source-confirmed start times are shown. Times are converted to IST.</p></section>}
    {tab === "teams" && <section><h2>Teams and rosters</h2>{!event.teams.length && <p>Participants are awaiting source confirmation.</p>}<div className={s.teams}>{event.teams.map(t => <div key={t.id}>{event.media?.teamLogos?.[t.id]&&<EventLogo src={event.media.teamLogos[t.id]} width={80} height={64}/>}<h3>{t.name}</h3>{t.roster.length ? <ul>{t.roster.map(p => <li key={p.id}>{p.name} · {p.role}</li>)}</ul> : <p>Roster not confirmed.</p>}</div>)}</div></section>}
    {tab === "results" && <section><h2>Results</h2>
      {event.standings.filter(b => selected(b.stageId)).map((b, i) => <div key={i}><h3>{stageName(b.stageId)}{b.throughMatch !== null ? ` · After match ${b.throughMatch}` : " · Published checkpoint"}</h3><Table caption="Organizer’s published rank order" columns={["Rank", "Team", "Played", "Points", "Wins", "Eliminations"]} rows={[...b.rows].sort((a, c) => a.rank - c.rank).map(r => [r.rank, team(r.teamId), display(r.played), r.points, display(r.wins), display(r.eliminations)])}/><Source url={b.sourceUrl}/></div>)}
      {br.length > 0 && <div className={s.match}><label>Match scorecard<select value={chosen?.id ?? ""} onChange={e => setMatchId(e.target.value)}>{br.map((m, i) => <option key={m.id} value={m.id}>{stageName(m.stageId)} · {m.map} · {m.number?`Match ${m.number}`:`Scorecard ${i+1}`}</option>)}</select></label>{chosen && <><Table caption="Actual finishing placements" columns={["Place", "Team", "Eliminations", "Points"]} rows={[...chosen.results].sort((a, b) => a.placement - b.placement).map(r => [r.placement, team(r.teamId), r.eliminations, display(r.points)])}/><Source url={chosen.sourceUrl}/></>}</div>}
      {boards.length > 0 && <div className={s.match}><label>Published match points table<select value={board?.id ?? ""} onChange={e => setMatchId(e.target.value)}>{boards.map((m, i) => <option key={m.id} value={m.id}>{stageName(m.stageId)} · {m.map} · Scoreboard {i + 1}</option>)}</select></label>{board && <><Table caption="Points-table rank; survival placement is not supplied" columns={["Rank", "Team", "Placement points", "Eliminations", "Total points"]} rows={[...board.rows].sort((a, b) => a.scoreboardRank - b.scoreboardRank).map(r => [r.scoreboardRank, team(r.teamId), r.placementPoints, r.eliminations, r.points])}/><Source url={board.sourceUrl}/></>}</div>}
      {event.series.filter(m => selected(m.stageId)).map(m => <details className={s.match} key={m.id}><summary>{team(m.teamIds[0])} {m.score[0] ?? "—"} : {m.score[1] ?? "—"} {team(m.teamIds[1])} · {m.bestOf ? `BO${m.bestOf}` : "Format pending"} · {m.status === "reported" ? "Source result · details incomplete" : m.status}</summary><p>{stageName(m.stageId)}</p>{m.maps.length > 0 && <Table caption="Source-confirmed map results" columns={["Map", ...(event.format === "codm" ? ["Mode"] : []), team(m.teamIds[0]), team(m.teamIds[1]), "Winner"]} rows={m.maps.map(v => [v.name, ...(event.format === "codm" ? [v.mode] : []), display(v.score[0]), display(v.score[1]), team(v.winnerId)])}/>}<Source url={m.sourceUrl}/>{m.destinations?.map(edge => <p key={edge.outcome}>{edge.outcome === "win" ? "Winner" : "Loser"} advances to {stageName(event.series.find(v => v.id === edge.seriesId)?.stageId ?? edge.seriesId)}.</p>)}</details>)}
      {!event.series.length && !event.brMatches.length && !event.standings.length && !event.matchStandings?.length && <p>Verified numerical results have not been published yet.</p>}
    </section>}
    {tab === "statistics" && <section><h2>Player statistics</h2><label>Team<select value={statsTeam} onChange={e => setStatsTeam(e.target.value)}><option value="">All teams</option>{event.teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>{stats.length ? <PagedTable key={`${stage}-${statsTeam}`} caption="Statistics retain their source stage and match scope" columns={["Player", "Team", "Stage", "Scope", ...metrics]} rows={stats.map(p => [event.teams.find(t => t.id === p.teamId)?.roster.find(v => v.id === p.playerId)?.name ?? p.playerId, team(p.teamId), stageName(p.stageId), p.matchId ? (()=>{const m=event.brMatches.find(m=>m.id===p.matchId);return m?`${m.map}${m.number?` · Match ${m.number}`:""}`:"Match scorecard";})() : "Stage total", ...metrics.map(k => display(p.metrics[k]))])}/> : <p>Player statistics are awaiting source confirmation.</p>}{(event.teamStatistics ?? []).filter(t => selected(t.stageId) && (!statsTeam || t.teamId === statsTeam)).length > 0 && <><h2>Team statistics</h2><PagedTable caption="Source-reported team totals" columns={["Team", "Stage", "Metrics", "Source"]} rows={(event.teamStatistics ?? []).filter(t => selected(t.stageId) && (!statsTeam || t.teamId === statsTeam)).map(t => [team(t.teamId), stageName(t.stageId), Object.entries(t.metrics).map(([k, v]) => `${k}: ${v ?? "—"}`).join(" · "), <Source key={t.id} url={t.sourceUrl}/>])}/></>}</section>}
  </article>;
}
function Source({ url }: { url: string }) { return <a href={url} target="_blank" rel="noopener noreferrer">Source: {new URL(url).hostname}</a>; }
