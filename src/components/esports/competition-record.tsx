"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, XIcon } from '@phosphor-icons/react';
import type { Competition } from '@/lib/esports/competition';
import { CompetitionBanner, CompetitionBroadcast, CompetitionSeriesList, CompetitionSources, CompetitionStandings, CompetitionTable, CompetitionTeamName, competitionDates, competitionStamp, competitionValue } from './competition-presentation';
import { EsportsEventNavigation } from './esports-event-navigation';
import { EventRoster } from './event-archive';
import { EventNews } from './event-news';
import { EsportsSelect } from './esports-select';
import {dismissTeamDialogOnBackdrop} from './bgmi-showdown';
import {competitionPrizeLabel} from '@/lib/esports/competition-listing';
import archive from './event-archive.module.css';
import live from './bgmi-live-feed.module.css';

function Panel({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <section className={archive.panel}><header className={archive.panelHeader}><h2>{title}</h2>{note && <span>{note}</span>}</header>{children}</section>;
}
function PagedTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  const [page, setPage] = useState(0), count = Math.max(1, Math.ceil(rows.length / 40)), active = Math.min(page, count - 1);
  return <><CompetitionTable caption={caption} columns={columns} rows={rows.slice(active * 40, active * 40 + 40)}/>{count > 1 && <div className={archive.pagination}><button type="button" aria-label="Previous rows" disabled={!active} onClick={() => setPage(active - 1)}><CaretLeftIcon size={16}/></button><span aria-live="polite">Page {active + 1} of {count}</span><button type="button" aria-label="Next rows" disabled={active + 1 === count} onClick={() => setPage(active + 1)}><CaretRightIcon size={16}/></button></div>}</>;
}

export function CompetitionRecordView({ event, checkedAt, preview = false, activeTab = 'overview' }: { event: Competition; checkedAt: string; preview?: boolean; activeTab?: string }) {
  const [previewTab, setPreviewTab] = useState('overview'), [stage, setStage] = useState(''), [matchId, setMatchId] = useState(''), [statsTeam, setStatsTeam] = useState(''), [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const router = useRouter(), root = useRef<HTMLDivElement>(null), title = useRef<HTMLElement>(null), dialog = useRef<HTMLDialogElement>(null);
  const tab = preview ? previewTab : activeTab;
  useEffect(() => {
    if (preview || event.lifecycle?.phase !== 'ongoing') return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 60000);
    return () => window.clearInterval(timer);
  }, [preview, event.lifecycle?.phase, router]);
  useLayoutEffect(() => {
    const heading = title.current; if (!heading) return;
    const measure = () => root.current?.style.setProperty('--event-title-height', `${heading.getBoundingClientRect().height}px`);
    measure(); const observer = new ResizeObserver(measure); observer.observe(heading); return () => observer.disconnect();
  }, [event.name]);
  const inspect = (id: string) => { setSelectedTeam(id); dialog.current?.showModal(); };
  const roster = event.teams.find(t => t.id === selectedTeam);
  const team = (id: string | null) => event.teams.find(t => t.id === id)?.name ?? 'TBD';
  const stageName = (id: string) => event.stages.find(s => s.id === id)?.name ?? 'Published stage';
  const selected = (id: string) => !stage || stage === id;
  const br = event.brMatches.filter(m => selected(m.stageId)), boards = (event.matchStandings ?? []).filter(m => selected(m.stageId));
  const chosen = br.find(m => m.id === matchId) ?? br.at(-1), board = boards.find(b => b.id === matchId) ?? boards.at(-1);
  const stats = (event.statistics ?? []).filter(s => selected(s.stageId) && (!statsTeam || s.teamId === statsTeam));
  const metrics = [...new Set(stats.flatMap(p => Object.keys(p.metrics)))];
  const currentBoard = stage ? event.standings.find(b => b.stageId === stage) : event.standings.find(b => b.stageId === event.lifecycle?.stageId) ?? event.standings.at(-1);
  const status = event.lifecycle?.phase === 'ongoing' ? 'Ongoing' : event.status === 'completed' ? 'Completed' : event.lifecycle?.phase === 'schedule-ended' ? 'Event ended · final results pending' : event.status === 'upcoming' ? 'Upcoming' : 'Published event record';
  const tabs = [['overview', 'Overview'], ['awards', 'MVPs & awards'], ['matches', 'Matches & streams'], ['format', 'Format & groups'], ['teams', 'Teams & rosters'], ['prizes', 'Prize pool'], ['statistics', 'Statistics'], ['progression', 'Road to final'], ['news', 'News']];
  const scheduleRows:ReactNode[][]=(event.fixtures??[]).length?(event.fixtures??[]).filter(f=>selected(f.stageId)).map(f=>[f.label,f.startsAt?competitionStamp(f.startsAt):'Time awaiting confirmation',<span key={f.id}>{f.broadcastUrl&&<a href={f.broadcastUrl} target="_blank" rel="noopener noreferrer">Broadcast </a>}{f.resultImageUrl&&<a href={f.resultImageUrl} target="_blank" rel="noopener noreferrer">Result graphic </a>}{f.teamListImageUrl&&<a href={f.teamListImageUrl} target="_blank" rel="noopener noreferrer">Team list</a>}</span>]):event.series.filter(m=>selected(m.stageId)).map(m=>[`${team(m.teamIds[0])} vs ${team(m.teamIds[1])}`,m.startsAt?competitionStamp(m.startsAt):'Time awaiting confirmation','—']);
  const matches = <><div className={live.watchGrid}><CompetitionBroadcast event={event}/><Panel title="Match schedule" note={competitionDates(event)}><PagedTable caption="Published match schedule" columns={['Match', 'Starts', 'Links']} rows={scheduleRows}/>{!scheduleRows.length && <p className={archive.empty}>Match start times have not been supplied by the source.</p>}</Panel></div>
    {event.series.length > 0 && <><hr className={live.sectionDivider}/><CompetitionSeriesList event={event} series={event.series.filter(m => selected(m.stageId))} onInspect={inspect}/></>}
    {br.length > 0 && <><hr className={live.sectionDivider}/><Panel title="Match scorecards"><div className={archive.filters}><EsportsSelect label="Match" value={chosen?.id ?? ''} onValueChange={setMatchId} options={br.map((m,i)=>({value:m.id,label:stageName(m.stageId)+' · '+m.map+' · '+(m.number?'Match '+m.number:'Scorecard '+(i+1))}))}/></div>{chosen && <CompetitionTable caption="Actual finishing placements" columns={['Place', 'Team', 'Eliminations', 'Points']} rows={[...chosen.results].sort((a, b) => a.placement - b.placement).map(r => [r.placement, <CompetitionTeamName key={r.teamId} event={event} id={r.teamId} onInspect={inspect}/>, r.eliminations, competitionValue(r.points)])}/>}</Panel></>}
    {boards.length > 0 && <><hr className={live.sectionDivider}/><Panel title="Match points tables" note="Scoreboard rank is not finishing placement"><div className={archive.filters}><EsportsSelect label="Scoreboard" value={board?.id ?? ''} onValueChange={setMatchId} options={boards.map((b,i)=>({value:b.id,label:stageName(b.stageId)+' · '+b.map+' · Scoreboard '+(i+1)}))}/></div>{board && <CompetitionTable caption="Source points-table order; survival placement is not supplied" columns={['Rank', 'Team', 'Placement points', 'Eliminations', 'Total']} rows={[...board.rows].sort((a, b) => a.scoreboardRank - b.scoreboardRank).map(r => [r.scoreboardRank, <CompetitionTeamName key={r.teamId} event={event} id={r.teamId} onInspect={inspect}/>, r.placementPoints, r.eliminations, r.points])}/>}</Panel></>}
    {!br.length && !boards.length && !event.series.length && <p className={archive.coverageNote}>Match scorecards have not been published yet.</p>}</>;

  return <>
    {!preview && <CompetitionBanner event={event} checkedAt={checkedAt}/>}
    <div ref={root} className={live.page} data-detail="true" data-event-detail-root data-competition-record={event.id}>
      <header ref={title} data-event-heading className={live.heading}><div><h1>{event.name}{currentBoard ? ` - ${stageName(currentBoard.stageId)}` : ''}</h1></div><div className={live.checkpoint}><time dateTime={checkedAt}>{competitionStamp(checkedAt)}</time><span>{status}</span></div></header>
      {preview ? <nav className={archive.segmented} aria-label="Event preview sections">{tabs.map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setPreviewTab(id)}>{label}</button>)}</nav> : <EsportsEventNavigation event={{ game: event.game, slug: event.id }} activeTab={tab} mode="completed"/>}
      {!['awards', 'prizes', 'news'].includes(tab) && <div className={archive.filters}><EsportsSelect label="Stage" value={stage||'all'} onValueChange={value=>{setStage(value==='all'?'':value);setMatchId('');}} options={[{value:'all',label:'All stages'},...event.stages.map(s=>({value:s.id,label:s.name}))]}/></div>}
      {tab === 'overview' && <>{currentBoard && <><CompetitionStandings event={event} board={currentBoard} onInspect={inspect}/><hr className={live.sectionDivider}/></>}{event.series.length > 0 && <><CompetitionSeriesList event={event} series={event.series.slice(-8)} onInspect={inspect}/><hr className={live.sectionDivider}/></>}<Panel title="Event overview" note={event.format === 'battle-royale' ? 'Battle royale' : event.format === 'codm' ? 'Mode-based series' : 'Tactical series'}><dl className={archive.facts}>{[{ label: 'Organizers', value: event.organizer }, { label: 'Venue', value: event.venue }, { label: 'Event dates', value: competitionDates(event) }, { label: 'Participating teams', value: event.teams.length || null }, { label: 'Tournament stages', value: event.stages.length || null }, { label: 'Available scorecards', value: (event.recordedScorecardCount ?? (event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0))) || null }].map(f => <div key={f.label}><dt>{f.label}</dt><dd>{competitionValue(f.value)}</dd></div>)}</dl></Panel></>}
      {tab === 'matches' && matches}
      {tab === 'teams' && <Panel title="Teams & rosters" note={`${event.teams.length} registered teams`}><div className={archive.teamGrid}>{event.teams.map(t => <section key={t.id} className={archive.teamCard}><CompetitionTeamName event={event} id={t.id} onInspect={inspect}/><EventRoster players={t.roster.map(p => ({ ...p, isIgl: /\bigl\b/i.test(p.role), isStaff: /coach|manager|analyst|staff/i.test(p.role) }))}/></section>)}</div>{!event.teams.length && <p className={archive.empty}>Participants are awaiting source confirmation.</p>}</Panel>}
      {tab === 'format' && <Panel title="Format & groups"><div className={archive.stageList}>{event.stages.map(s => <details key={s.id} className={archive.stage} open><summary><div><h3>{s.name}</h3><span>{s.format}</span></div><CaretDownIcon size={18} aria-hidden="true"/></summary><div className={archive.stageBody}><div className={archive.rules}>{s.rules.map((r, i) => <p key={i}>{r}</p>)}</div>{!s.rules.length && <p className={archive.coverageNote}>Detailed stage rules have not been supplied by the source.</p>}</div></details>)}</div>{!event.stages.length && <p className={archive.empty}>Stage rules and groups are awaiting confirmation.</p>}</Panel>}
      {tab === 'prizes' && <Panel title="Prize pool"><dl className={archive.prizeTotals}><div><dt>Total prize pool</dt><dd>{competitionPrizeLabel(event.prizePool)}</dd></div><div><dt>Prize distribution</dt><dd>Awaiting source data</dd></div></dl></Panel>}
      {tab === 'awards' && <Panel title="MVPs & awards">{event.awards.length ? <CompetitionTable caption="Source-confirmed awards" columns={['Award', 'Recipient']} rows={event.awards.map(a => [a.title, a.recipient])}/> : <p className={archive.empty}>Awards have not been supplied by the source.</p>}</Panel>}
      {tab === 'progression' && <Panel title="Road to final"><div className={archive.stageList}>{event.series.filter(m => selected(m.stageId) && m.destinations?.length).map(m => <details className={archive.stage} key={m.id} open><summary><h3>{team(m.teamIds[0])} vs {team(m.teamIds[1])}</h3><CaretDownIcon size={18} aria-hidden="true"/></summary><div className={archive.stageBody}>{m.destinations!.map(edge => <p className={archive.coverageNote} key={edge.outcome}>{edge.outcome === 'win' ? 'Winner' : 'Loser'} advances to {stageName(event.series.find(s => s.id === edge.seriesId)?.stageId ?? '')}.</p>)}</div></details>)}</div>{!event.series.some(m => m.destinations?.length) && <p className={archive.empty}>Qualification paths have not been supplied by the source. Confirmed stages are listed under Format & groups.</p>}</Panel>}
      {tab === 'statistics' && <Panel title="Player & team statistics"><div className={archive.filters}><EsportsSelect label="Team" value={statsTeam||'all'} onValueChange={value=>setStatsTeam(value==='all'?'':value)} options={[{value:'all',label:'All teams'},...event.teams.map(t=>({value:t.id,label:t.name}))]}/></div>{stats.length ? <PagedTable key={`${stage}-${statsTeam}`} caption="Source-scoped player statistics" columns={['Player', 'Team', 'Stage', 'Scope', ...metrics]} rows={stats.map(p => [event.teams.find(t => t.id === p.teamId)?.roster.find(r => r.id === p.playerId)?.name ?? 'Player', team(p.teamId), stageName(p.stageId), p.matchId ? (() => { const m = event.brMatches.find(m => m.id === p.matchId); return m ? `${m.map}${m.number ? ` · Match ${m.number}` : ''}` : 'Match scorecard'; })() : 'Stage total', ...metrics.map(k => competitionValue(p.metrics[k]))])}/> : <p className={archive.empty}>Player statistics are awaiting source confirmation.</p>}{(event.teamStatistics ?? []).filter(t => selected(t.stageId) && (!statsTeam || t.teamId === statsTeam)).length > 0 && <CompetitionTable caption="Source-reported team totals" columns={['Team', 'Stage', 'Metrics']} rows={(event.teamStatistics ?? []).filter(t => selected(t.stageId) && (!statsTeam || t.teamId === statsTeam)).map(t => [team(t.teamId), stageName(t.stageId), Object.entries(t.metrics).map(([k, value]) => `${k}: ${value ?? '—'}`).join(' · ')])}/>}</Panel>}
      {tab === 'news' && <EventNews entries={[]}/>}
      <hr className={live.sectionDivider}/><CompetitionSources event={event} checkedAt={checkedAt}/>
      <dialog ref={dialog} className={live.teamPanel} aria-labelledby="competition-team-title" onPointerDown={dismissTeamDialogOnBackdrop} onClose={() => setSelectedTeam(null)}><header className={live.teamPanelHeader}><h2 id="competition-team-title">{roster?.name ?? 'Team details'}</h2><button type="button" className={live.teamPanelClose} aria-label="Close team details" onClick={() => dialog.current?.close()}><XIcon size={22} aria-hidden="true"/></button></header>{roster && <div className={live.teamPanelBody}><div className={live.teamPanelEvent}><strong>{event.name}</strong><span>Registered roster</span></div><EventRoster players={roster.roster.map(p => ({ ...p, isIgl: /\bigl\b/i.test(p.role), isStaff: /coach|manager|analyst|staff/i.test(p.role) }))}/></div>}</dialog>
    </div>
  </>;
}
