"use client";

import Link from 'next/link';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import type { PublishedCompetition } from '@/lib/esports/competition';
import { esportsHref } from '@/lib/esports/section-navigation';
import { CompetitionBroadcast, CompetitionSeriesList, CompetitionSources, CompetitionStandings, competitionStamp, competitionValue } from './competition-presentation';
import live from './bgmi-live-feed.module.css';
import listing from './completed-event-list.module.css';

export function CompetitionLiveFeed({ record, now }: { record: PublishedCompetition; now: number }) {
  const event = record.published, stageId = event.lifecycle?.stageId;
  const board = event.standings.find(b => b.stageId === stageId) ?? event.standings.at(-1);
  const series = event.series.filter(m => !stageId || m.stageId === stageId).slice(-12);
  const matches = event.brMatches.filter(m => !stageId || m.stageId === stageId).slice(-8);
  const fixtures = (event.fixtures ?? []).filter(m => !stageId || m.stageId === stageId).slice(-8);
  const stageName = event.stages.find(s => s.id === stageId)?.name;
  const stale = now - Date.parse(record.checkedAt) > 45 * 60000;
  return <section className={live.page} aria-label={`${event.name} event feed`} data-competition-feed={event.id}>
    <header className={live.heading}><div><div className={live.titleLine}><h1>{event.name}{stageName ? ` - ${stageName}` : ''}</h1>{event.lifecycle?.matchLive && <span className={listing.liveBadge}>LIVE</span>}</div><p>{event.venue ?? 'Venue awaiting confirmation'}</p></div><div className={live.checkpoint}><time dateTime={record.checkedAt}>{competitionStamp(record.checkedAt)}</time><span>{stale ? 'Last verified data' : 'Published results'}</span></div></header>
    <div className={live.watchGrid}><CompetitionBroadcast event={event}/><aside className={live.scheduleColumn}><header className={live.scheduleHeader}><div><h2>{matches.length ? 'Latest match results' : 'Event schedule'}</h2><p>{stageName ?? 'Published sessions'}</p></div></header><div className={live.scheduleList} role="list" aria-label="Event match updates">{matches.length ? matches.map(m => { const winner = m.results.find(r => r.placement === 1); return <div role="listitem" key={m.id} className={live.scheduleMatch} data-state="Completed"><span className={live.matchNumber}>{m.number ? String(m.number).padStart(2, '0') : '—'}</span><span className={live.mapInfo}><strong>{m.map}</strong><span className={live.scheduleWinner}>{event.teams.find(t => t.id === winner?.teamId)?.name ?? 'Winner awaiting confirmation'}</span></span><span className={live.scoreBreakdown}><span><small>Total points</small><strong>{competitionValue(winner?.points)}</strong></span><span><small>Finish points</small><strong>{competitionValue(winner?.eliminations)}</strong></span></span></div>; }) : fixtures.map(f => <div role="listitem" key={f.id} className={live.scheduleMatch}><span className={live.mapInfo}><strong>{f.label}</strong><span className={live.scheduleWinner}>{f.startsAt ? competitionStamp(f.startsAt) : 'Time awaiting confirmation'}</span></span></div>)}{!matches.length && !fixtures.length && series.map(m=><div role="listitem" key={m.id} className={live.scheduleMatch}><span className={live.mapInfo}><strong>{event.teams.find(t=>t.id===m.teamIds[0])?.name??'TBD'} vs {event.teams.find(t=>t.id===m.teamIds[1])?.name??'TBD'}</strong><span className={live.scheduleWinner}>{m.startsAt?competitionStamp(m.startsAt):'Time awaiting confirmation'}</span></span></div>)}{!matches.length && !fixtures.length && !series.length && <div className={live.recordingEmpty}><p>Match start times have not been supplied by the source.</p></div>}</div></aside></div>
    {board && <><hr className={live.sectionDivider}/><CompetitionStandings event={event} board={board}/></>}
    {series.length > 0 && <><hr className={live.sectionDivider}/><CompetitionSeriesList event={event} series={series}/></>}
    <hr className={live.sectionDivider}/><CompetitionSources event={event} checkedAt={record.checkedAt}/>
    <Link className={listing.cardFooter} href={esportsHref(event.game, `events/${event.id}`)}>View event, teams and match results<ArrowUpRightIcon size={17} aria-hidden="true"/></Link>
  </section>;
}
