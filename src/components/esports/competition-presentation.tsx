"use client";

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowLeftIcon, ArrowUpRightIcon, BroadcastIcon, CalendarBlankIcon, CaretDownIcon, MapPinIcon, ShieldCheckIcon, UsersThreeIcon } from '@phosphor-icons/react';
import type { Competition, PublishedCompetition } from '@/lib/esports/competition';
import { competitionListingCategory, competitionPrizeLabel } from '@/lib/esports/competition-listing';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { formatEsportsDate, formatEsportsDateTime } from '@/lib/esports/date-time';
import { esportsHref } from '@/lib/esports/section-navigation';
import { esportsGames } from '@/lib/esports/types';
import { competitionSchedule } from '@/lib/esports/competition-schedule';
import { EsportsImageCredit } from './esports-image-credit';
import { EventLogo } from './event-logo';
import { CompetitionChampionArtwork } from './competition-champion-artwork';
import { EventStatusBadge } from './event-status-badge';
import { TrophyImage } from './trophy-image';
import { EsportsSelect } from './esports-select';
import archive from './event-archive.module.css';
import listing from './completed-event-list.module.css';
import live from './bgmi-live-feed.module.css';
import hub from './bgmi-showdown.module.css';
import tactical from './valorant-showdown.module.css';

export const competitionValue = (value: unknown): ReactNode => value === null || value === undefined ? '—' : typeof value === 'number' ? value.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : String(value);
export const competitionStamp = (value: string) => formatEsportsDateTime(new Date(value));
export const competitionDates = (event: Competition) => event.startsOn ? `${formatEsportsDate(new Date(event.startsOn + 'T00:00:00Z'))}${event.endsOn ? ' – ' + formatEsportsDate(new Date(event.endsOn + 'T00:00:00Z')) : ''}` : 'Dates awaiting confirmation';

export function CompetitionTags({ event, checkedAt, centered = false }: { event: Competition; checkedAt: string; centered?: boolean }) {
  const category = competitionListingCategory({ published: event, checkedAt } as PublishedCompetition);
  const status = event.status === 'cancelled' ? 'Cancelled' : event.lifecycle?.phase === 'completed' || event.status === 'completed' ? 'Completed' : category === 'past' ? 'Results pending' : category === 'ongoing' ? 'Ongoing' : 'Upcoming';
  return <div className={`${listing.tags} ${centered ? listing.centeredTags : ''}`} aria-label="Event tags"><EventStatusBadge status={status}/><span data-tag="game">{esportsGames.find(g => g.id === event.game)!.label}</span>{event.organizer && <><i className={listing.tagsDivider} aria-hidden="true"/><div className={listing.organizerBox}><span>Organised by</span><strong>{event.organizer}</strong></div></>}</div>;
}

export function CompetitionBanner({ event, checkedAt }: { event: Competition; checkedAt: string }) {
  const artwork = eventLogoArtwork({ game: event.game, id: event.id, ...event.media });
  const card = competitionSchedule(event);
  const metrics = [{ label: 'Participating teams', value: event.teams.length || null }, { label: 'Stages', value: event.stages.length || null }, { label: event.format === 'battle-royale' ? 'Match scorecards' : 'Series records', value: event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0) || null }];
  return <div className={listing.detailBanner}>
    <Link className={listing.back} href={esportsHref(event.game, 'events')}><ArrowLeftIcon size={17} aria-hidden="true"/>Events</Link>
    <div className={listing.detailArtwork} data-image-kind={card.championArtwork ? "result" : card.bannerKind ?? "logo"} data-contain={card.bannerFit === "contain" || undefined} data-winner-photo={card.bannerIsWinner || undefined} style={{ background: card.bannerBackground ?? artwork.logoBackground }}>
      {card.championArtwork ? <CompetitionChampionArtwork eventName={event.name} result={card.championArtwork} detail />
        : <EventLogo src={card.bannerSrc ?? card.logoSrc ?? artwork.logoSrc} variants={card.bannerSrc ? undefined : artwork.logoVariants} alt={event.name} width={1600} height={900} sizes="100vw" eager />}
      {card.bannerSrc && card.bannerCredit && <EsportsImageCredit credit={card.bannerCredit} source={card.bannerSource} />}
    </div>
    <div className={listing.eventMeta}><div className={listing.eventMetaGrid}><div className={listing.metaInformation}>
      <dl className={listing.eventFacts}><div><dt><CalendarBlankIcon size={16} aria-hidden="true"/>Event dates</dt><dd>{competitionDates(event)}</dd></div><div><dt><MapPinIcon size={16} aria-hidden="true"/>Venue</dt><dd>{event.venue ?? 'To be confirmed'}</dd></div></dl>
      <dl className={listing.tournamentSummary} data-count={metrics.length} aria-label="Tournament numbers">{metrics.map(m => <div key={m.label}><dt>{m.label}</dt><dd>{competitionValue(m.value)}</dd></div>)}</dl>
    </div><section className={listing.prizeMeta} aria-label="Event prize pool"><p className={listing.prizeLabel}><TrophyImage size={21}/>Total prize pool</p><strong className={listing.prizeValue}>{competitionPrizeLabel(event.prizePool)}</strong></section></div><CompetitionTags event={event} checkedAt={checkedAt} centered/></div>
  </div>;
}

export function CompetitionTeamName({ event, id, onInspect }: { event: Competition; id: string | null; onInspect?: (id: string) => void }) {
  const team = event.teams.find(t => t.id === id), logo = id ? event.media?.teamLogos?.[id] : undefined;
  const content = <><span className={archive.logo}>{logo ? <EventLogo src={logo} width={36} height={36}/> : <UsersThreeIcon size={20} aria-hidden="true"/>}</span><span>{team?.name ?? 'TBD'}</span></>;
  return onInspect && team ? <button type="button" className={archive.teamName} onClick={() => onInspect(team.id)}>{content}</button> : <span className={archive.teamName}>{content}</span>;
}

export function CompetitionTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  return <div className={archive.tableScroll} tabIndex={0} role="region" aria-label={`${caption}, horizontally scrollable`}><table><caption className={hub.srOnly}>{caption}</caption><thead><tr>{columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((value, j) => <td key={j} className={j === r.length - 1 ? archive.total : undefined}>{value}</td>)}</tr>)}</tbody></table></div>;
}

export function CompetitionStandings({ event, board, onInspect }: { event: Competition; board: Competition['standings'][number]; onInspect?: (id: string) => void }) {
  const [query, setQuery] = useState(''), ordered = [...board.rows].sort((a, b) => a.rank - b.rank), half = Math.ceil(ordered.length / 2);
  const groups = ordered.length > 1 ? [ordered.slice(0, half), ordered.slice(half)] : [ordered];
  const stage = event.stages.find(s => s.id === board.stageId)?.name ?? 'Published standings';
  return <section className={live.standingsSection} aria-label={`${stage} standings`}>
    <header className={live.standingsHeading}><h2>Standings</h2><span>{stage}{board.throughMatch !== null ? ` · After match ${board.throughMatch}` : ''}</span><input type="search" aria-label={`Search ${stage} standings by team`} placeholder="Search team" value={query} onChange={e => setQuery(e.target.value)}/></header>
    <div className={live.standingsGrid}>{groups.map((group, i) => <section key={i} className={live.standingsCard} aria-label={`Ranks ${group[0]?.rank ?? 1}–${group.at(-1)?.rank ?? 1}`}><div className={live.standingsScroll} tabIndex={0} role="region" aria-label={`${stage} standings, horizontally scrollable`}><table className={live.standingsTable}><caption className={hub.srOnly}>{stage} · Source-confirmed rank order</caption><thead><tr>{['#', 'Team', 'MP', event.game === 'ffmax' ? 'Booyah' : 'WWCD', 'Finish', 'Position', 'Total'].map(c => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{group.filter(r => (event.teams.find(t => t.id === r.teamId)?.name ?? '').toLowerCase().includes(query.trim().toLowerCase())).map(r => <tr key={r.teamId}><td>{String(r.rank).padStart(2, '0')}</td><th scope="row"><CompetitionTeamName event={event} id={r.teamId} onInspect={onInspect}/></th><td>{competitionValue(r.played)}</td><td>{competitionValue(r.wins)}</td><td>{competitionValue(r.eliminations)}</td><td>{competitionValue(r.placementPoints)}</td><td className={live.standingTotal}>{r.points}</td></tr>)}</tbody></table></div></section>)}</div>
  </section>;
}

export function CompetitionSeriesList({ event, series = event.series, onInspect }: { event: Competition; series?: Competition['series']; onInspect?: (id: string) => void }) {
  const team = (id: string | null) => event.teams.find(t => t.id === id)?.name ?? 'TBD';
  return <section className={archive.panel}><header className={archive.panelHeader}><h2>{event.format === 'codm' ? 'Series & modes' : 'Series results'}</h2><span>{series.length} series</span></header><div className={archive.matchList}>{series.map(m => <details key={m.id} className={archive.match}><summary><span className={archive.matchInfo}><strong>{team(m.teamIds[0])} vs {team(m.teamIds[1])}</strong><small>{event.stages.find(s => s.id === m.stageId)?.name} · {m.bestOf ? `BO${m.bestOf}` : 'Format awaiting confirmation'} · {m.status === 'reported' ? 'Source result · details incomplete' : m.status}</small>{m.startsAt && <time dateTime={m.startsAt}>{competitionStamp(m.startsAt)}</time>}</span><span className={archive.matchTotal}>{competitionValue(m.score[0])} : {competitionValue(m.score[1])}<small>Series score</small></span><CaretDownIcon size={18} aria-hidden="true"/></summary><div className={tactical.seriesScore}><CompetitionTeamName event={event} id={m.teamIds[0]} onInspect={onInspect}/><b>{competitionValue(m.score[0])} : {competitionValue(m.score[1])}</b><CompetitionTeamName event={event} id={m.teamIds[1]} onInspect={onInspect}/></div>{m.maps.length ? <ol className={tactical.maps}>{m.maps.map((map, i) => <li key={map.id}><span className={tactical.mapNumber}>{String(i + 1).padStart(2, '0')}</span><div><h3>{map.name}{map.mode ? ` · ${map.mode}` : ''}</h3><small>{map.winnerId ? `${team(map.winnerId)} win` : 'Result awaiting confirmation'}</small></div><strong>{competitionValue(map.score[0])} : {competitionValue(map.score[1])}</strong></li>)}</ol> : <p className={archive.empty}>Map scorecards have not been supplied by the source.</p>}<p className={archive.coverageNote}><a href={m.sourceUrl} target="_blank" rel="noopener noreferrer">Match source</a></p></details>)}{!series.length && <p className={archive.empty}>Series results have not been published yet.</p>}</div></section>;
}

export function CompetitionBroadcast({ event }: { event: Competition }) {
  const [selected, setSelected] = useState(''), broadcasts = event.broadcasts ?? [], broadcast = broadcasts.find(b => b.id === selected) ?? broadcasts[0];
  let videoId: string | null = null;
  if (broadcast) { const u = new URL(broadcast.url); const candidate = u.hostname === 'youtu.be' ? u.pathname.slice(1) : /(^|\.)youtube\.com$/.test(u.hostname) ? u.searchParams.get('v') : null; if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) videoId = candidate; }
  return <section className={live.broadcast} aria-label="Event broadcast"><header className={live.broadcastHeader}><div><h2>Livestream & recordings</h2><p>{broadcast?.title ?? 'Official broadcast'}</p></div></header>
    {broadcasts.length > 1 && <div className={archive.filters}><EsportsSelect label="Broadcast" value={broadcast?.id ?? ''} onValueChange={setSelected} options={broadcasts.map(b=>({value:b.id,label:b.title+(b.kind==='recording'?' · Recording':'')}))}/></div>}
    <div className={live.player}>{videoId ? <iframe key={videoId} loading="lazy" src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0&playsinline=1&rel=0`} title={`${event.name} · ${broadcast.title}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/> : <div className={live.recordingEmpty}><BroadcastIcon size={28} aria-hidden="true"/><p>{broadcast ? 'Watch on the official channel.' : 'The source has not supplied a broadcast link yet.'}</p>{broadcast && <a href={broadcast.url} target="_blank" rel="noopener noreferrer">{broadcast.title}<ArrowUpRightIcon size={16} aria-hidden="true"/></a>}</div>}</div>
    <div className={live.broadcastFooter}><span><strong>{event.name}</strong></span>{broadcast && <a href={broadcast.url} target="_blank" rel="noopener noreferrer">Open broadcast<ArrowUpRightIcon size={14} aria-hidden="true"/></a>}</div>
  </section>;
}

export function CompetitionSources({ event, checkedAt }: { event: Competition; checkedAt: string }) {
  return <details className={live.sourceRecord}><summary><span><ShieldCheckIcon size={20} aria-hidden="true"/>Sources & event record</span><CaretDownIcon size={18} aria-hidden="true"/></summary><div className={live.sourceBody}><dl><div><dt>Event dates</dt><dd>{competitionDates(event)}</dd></div><div><dt>Sources checked</dt><dd>{competitionStamp(checkedAt)}</dd></div><div><dt>Available data</dt><dd>{event.coverage === 'calendar' ? 'Schedule' : event.coverage === 'complete' ? 'Full event record' : 'Partial event record'}</dd></div></dl>{event.missing.length > 0 && <p>Still awaiting source data: {event.missing.join(' · ')}.</p>}<ul>{event.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer"><span>{s.label}</span><ArrowUpRightIcon size={16} aria-hidden="true"/></a></li>)}</ul></div></details>;
}
