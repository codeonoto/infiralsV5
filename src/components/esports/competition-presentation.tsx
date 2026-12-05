"use client";

import Link from 'next/link';
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeftIcon, ArrowUpRightIcon, BroadcastIcon, BuildingsIcon, CalendarBlankIcon, CaretDownIcon, CaretUpIcon, DownloadSimpleIcon, MapPinIcon, PlayIcon, PushPinIcon } from '@phosphor-icons/react';
import { EsportsEmptyState } from './esports-empty-state';
import type { Competition, CompetitionSeries, PublishedCompetition } from '@/lib/esports/competition';
import { broadcastEmbed, broadcastWatchUrl } from '@/lib/esports/broadcast-embed';
import type { GameDisplaySettings } from '@/lib/esports/game-display';
import { gameProfiles, validStandingsBadgeColor } from '@/lib/esports/competition-validation.mjs';
import { competitionListingCategory, competitionPrizeLabel } from '@/lib/esports/competition-listing';
import { eventLogoArtwork } from '@/lib/esports/event-logo';
import { esportsIsoDay, formatEsportsDate, formatEsportsDateTime } from '@/lib/esports/date-time';
import { esportsHref } from '@/lib/esports/section-navigation';
import { esportsGames } from '@/lib/esports/types';
import { competitionSchedule } from '@/lib/esports/competition-schedule';
import { EsportsImageCredit } from './esports-image-credit';
import { EventLogo } from './event-logo';
import { CompetitionChampionArtwork } from './competition-champion-artwork';
import { EsportsArtworkImage } from './esports-artwork-image';
import { EventStatusBadge } from './event-status-badge';
import { StandingsWinCount } from './esports-win-mark';
import { StandingsPosterDownload } from './standings-download';
import { TrophyImage } from './trophy-image';
import { EsportsSelect } from './esports-select';
import { useEsportsPreference } from './use-esports-preference';
import { standingOutcomeColor, standingsContext, standingsDividers } from '@/lib/esports/standings-context';
import { competitionShowsTeamFlags } from '@/lib/esports/team-nationality';
import { StandingOutcomeBadge } from './standing-outcome-badge';
import { EsportsEditorialLink } from './esports-editorial-link';
import { EsportsReportTrigger } from './esports-report-trigger';
import { CompetitionTeamName } from './competition-team-name';
import { EventFinishBadge } from './event-card-podium';
import { competitionStandingsFinishes } from '@/lib/esports/event-podium';
import { EventOverviewHeading, EventSources } from './event-overview-section';
import { csvCell } from '@/lib/esports/studio-match-csv';
import archive from './event-archive.module.css';
import listing from './completed-event-list.module.css';
import live from './bgmi-live-feed.module.css';
import hub from './bgmi-showdown.module.css';
import medal from './esports-finishes.module.css';
import seriesStyles from './competition-series.module.css';
import viewer from './competition-viewer-controls.module.css';
import reportActions from './esports-report-actions.module.css';
import matchdayStyles from './battle-royale-live-feed.module.css';

export const competitionValue = (value: unknown): ReactNode => value === null || value === undefined ? '—' : typeof value === 'number' ? value.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : String(value);
export const competitionStamp = (value: string) => formatEsportsDateTime(new Date(value));
export const competitionDates = (event: Competition) => event.startsOn ? `${formatEsportsDate(new Date(event.startsOn + 'T00:00:00Z'))}${event.endsOn ? ' – ' + formatEsportsDate(new Date(event.endsOn + 'T00:00:00Z')) : ''}` : 'Dates awaiting confirmation';

export function CompetitionTags({ event, checkedAt, centered = false }: { event: Competition; checkedAt: string; centered?: boolean }) {
  const category = competitionListingCategory({ published: event, checkedAt } as PublishedCompetition);
  const status = event.status === 'cancelled' ? 'Cancelled' : event.lifecycle?.phase === 'completed' || event.status === 'completed' ? 'Completed' : category === 'past' ? 'Results pending' : category === 'ongoing' ? 'Ongoing' : 'Upcoming';
  return <div className={`${listing.tags} ${centered ? listing.centeredTags : ''}`} aria-label="Event tags">
    <div className={listing.tagGroup}>
      <EventStatusBadge status={status}/>
      <span data-tag="game">{esportsGames.find(g => g.id === event.game)!.label}</span>
    </div>
    {event.organizer && <><i className={listing.tagsDivider} aria-hidden="true"/><div className={listing.organizerBox}>
      {!centered && <i className={listing.organizerIcon} aria-hidden="true"><BuildingsIcon size={17} weight="duotone" /></i>}
      <span>Organised by</span><strong>{event.organizer}</strong>
    </div></>}
  </div>;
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

export { CompetitionTeamName } from './competition-team-name';

export function CompetitionTable({ caption, columns, rows, sort, columnWidths }: { caption: string; columns: string[]; rows: ReactNode[][];
  sort?: { column:number; order:"asc" | "desc"; onChange:(column:number) => void }; columnWidths?: readonly number[] }) {
  return <div className={archive.tableScroll} tabIndex={0} role="region" aria-label={`${caption}, horizontally scrollable`}>
    <table style={columnWidths && {tableLayout:"fixed",minWidth:columnWidths.reduce((sum,width)=>sum+width,0)}}>
    <caption className={hub.srOnly}>{caption}</caption>
    {columnWidths && <colgroup>{columnWidths.map((width,index)=><col key={index} style={{width}}/>)}</colgroup>}
    <thead><tr>{columns.map((label,index) => {
      const active = sort?.column === index;
      return <th scope="col" key={index} aria-sort={active ? sort?.order === "asc" ? "ascending" : "descending" : undefined}>
        {sort ? <button type="button" className={archive.sortButton} onClick={() => sort.onChange(index)}>
          <span>{label}</span>
          {columnWidths ? <span className={archive.sortDirections} aria-hidden="true">
            <CaretUpIcon size={11} weight={active && sort.order === "asc" ? "bold" : "regular"} data-sort-direction="asc"/>
            <CaretDownIcon size={11} weight={active && sort.order === "desc" ? "bold" : "regular"} data-sort-direction="desc"/>
          </span> : <CaretDownIcon size={13} aria-hidden="true" style={{ transform:active && sort.order === "asc" ? "rotate(180deg)" : undefined, opacity:active ? 1 : .4 }}/>}
        </button> : label}
      </th>;
    })}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((value, j) => <td key={j} className={j === r.length - 1 ? archive.total : undefined}
      data-stat-sorted={sort?.column === j || undefined}>{value}</td>)}</tr>)}</tbody></table></div>;
}

export function CompetitionStandings({ event, board, stageId = board?.stageId, onInspect, onInspectStage, headerActions, filters, compact = false, daily = false, display, layout }: {
  event: Competition; board?: Competition['standings'][number]; stageId?: string; onInspect?: (id: string) => void;
  onInspectStage?: (id:string,label:string) => void;
  headerActions?: ReactNode; filters?: ReactNode; compact?: boolean; daily?: boolean; display?: GameDisplaySettings; layout?: "live-feed" | "overview";
}) {
  const [query, setQuery] = useState('');
  const [pin, setPin] = useEsportsPreference(`pin.${event.game}.${event.id}`);
  const ordered = [...(board?.rows ?? [])].sort((a, b) => a.rank - b.rank);
  const {cut,outcomes,previousRanks} = standingsContext(event,board,daily);
  const overview = layout === "overview";
  const inFeed = layout === "live-feed" || overview;
  const finishes = new Map((overview && !daily ? competitionStandingsFinishes(event, board) : []).map(finish => [finish.teamId,finish]));
  const pinned = ordered.find(row => row.teamId === pin);
  const reference = pinned ?? ordered[0];
  const groups = Array.from({ length: Math.ceil(ordered.length / 8) }, (_, index) => ordered.slice(index * 8, index * 8 + 8));
  const stageConfig = event.stages.find(s => s.id === stageId);
  const stage = stageConfig?.name;
  const standingsDisplay = stageConfig?.standingsDisplay;
  const mode = standingsDisplay?.mode ?? "divisions";
  const rankDivisions = mode === "divisions" ? standingsDisplay?.divisions : undefined;
  const smash = mode === "divisions" ? standingsDisplay?.smash : undefined;
  const useTags = mode === "badges";
  const standingsLabel = [stage, board?.lobby, daily && board?.recordedOn ? formatEsportsDate(board.recordedOn) : undefined,
    board?.scorecardsOnly ? 'scorecard totals' : 'standings'].filter(Boolean).join(' ');
  const teams = new Map(event.teams.map(team => [team.id, team]));
  const referenceName = reference && teams.get(reference.teamId)?.name;
  const defaultWinLabel = event.game === 'ffmax' ? 'Booyah' : event.format === 'battle-royale' ? 'WWCD' : 'Wins';
  const winLabel = display?.winLabel || defaultWinLabel;
  const hasBonus = ordered.some(row => (row.bonusPoints ?? 0) !== 0);
  const columns = [
    { label: 'MP', title: 'Matches played', key: 'played' },
    { label: winLabel, title: winLabel === 'WWCD' ? 'Winner Winner Chicken Dinner' : 'Wins', key: 'wins' },
    { label: 'Finish', title: 'Eliminations', key: 'eliminations' },
    { label: 'Pos', title: 'Placement points', key: 'placementPoints' },
    ...(hasBonus ? [{ label: 'Bonus', title: 'Bonus points', key: 'bonusPoints' } as const] : []),
  ] as const;
  const normalizedQuery = query.trim().toLowerCase();
  const visibleRows = normalizedQuery ? ordered.filter(row => {
    const team = teams.get(row.teamId);
    return `${team?.name ?? ''} ${team?.code ?? ''}`.toLowerCase().includes(normalizedQuery);
  }) : ordered;
  const visibleTeams = new Set(visibleRows.map(row => row.teamId));
  const allDividers = standingsDividers(standingsDisplay, ordered);
  const dividers = normalizedQuery ? standingsDividers(standingsDisplay, ordered, visibleRows) : allDividers;
  const showCutline = mode !== "none" && !allDividers.size && !!cut && cut < ordered.length;
  const pinControl = ordered.length > 0 && <EsportsSelect label="Pin team" menuAppearance="profile" value={pinned?.teamId ?? ""}
    options={[{value:"",label:"None"},...ordered.map(row => ({value:row.teamId,label:teams.get(row.teamId)?.name ?? row.teamId}))]}
    onValueChange={setPin}/>;
  const search = <label className={live.standingSearch}><span>Search team</span><input type="search" aria-label="Search standings by team"
    placeholder="Name or code" value={query} onChange={e => setQuery(e.target.value)}/></label>;
  const boardDetail = [stage,board?.lobby,board?.scorecardsOnly ? 'Scorecard totals' : undefined,
    board?.throughMatch != null ? board.scorecardsOnly ? `${board.throughMatch} recorded matches` : `After match ${board.throughMatch}` : undefined]
    .filter(Boolean).join(' · ');
  const poster = (!compact || overview) && board?.throughMatch != null && ordered.length > 0 && event.format === 'battle-royale' && <StandingsPosterDownload
        id={[event.id, daily ? board.recordedOn : undefined].filter(Boolean).join('-')} data={{
          game: display?.displayName || esportsGames.find(game => game.id === event.game)!.label, event: event.name, stage: stage ?? 'Standings', group: board.lobby,
          day: board.dayNumber, date: board.recordedOn, afterMatch: board.throughMatch, winLabel,
          showChicken: defaultWinLabel === 'WWCD',
          showFlags: competitionShowsTeamFlags(event),
          officialUrl: display?.displayName ? `https://${gameProfiles[event.game].hosts[0]}/` : undefined,
          status: !daily && !board.scorecardsOnly && event.status === 'completed' ? 'completed' : 'ongoing',
          eventLogoSrc: event.media?.logoSrc, eventLogoVariants: event.media?.logoVariants,
          teams: ordered.map(row => ({ ...row, id: row.teamId, team: teams.get(row.teamId)?.name ?? row.teamId,
            code: teams.get(row.teamId)?.code ?? '', countryCode: teams.get(row.teamId)?.countryCode,
            logoSrc: event.media?.teamLogos?.[row.teamId], placement: row.placementPoints ?? null })),
        }}/>;
  const csv = overview && !poster && ordered.length > 0 ? [
    ['Rank','Team',...columns.map(column => column.title),'Total points'],
    ...ordered.map(row => {
      const name = teams.get(row.teamId)?.name ?? row.teamId;
      return [row.rank,/^\s*[=+@-]/.test(name) ? "'"+name : name,...columns.map(column => row[column.key]),row.points];
    }),
  ].map(row => row.map(csvCell).join(',')).join('\r\n') : undefined;
  const download = poster || (csv && <a className={reportActions.action} download={`${event.id}-${stageId ?? 'overall'}-standings.csv`}
    href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv)}><DownloadSimpleIcon size={16} aria-hidden="true"/>Download point table</a>);
  return <section className={live.standingsSection} data-competition-standings data-compact={compact || undefined}
    data-layout={inFeed ? "live-feed" : undefined} data-overview-table={overview || undefined} aria-label={standingsLabel}>
    {overview && <EventOverviewHeading title="Points table" detail={boardDetail} action={download}/>}
    {inFeed ? <div className={live.standingFilters} role="group" aria-label="Points Table controls">
      {filters}{pinControl}{search}
    </div> : <header className={live.standingsHeading}>
      <h2 className={compact ? hub.srOnly : undefined}>Standings</h2>
      {headerActions ?? <span>{stage && onInspectStage && stageId ? <EsportsReportTrigger onClick={() => onInspectStage(stageId,stage)}>{stage}</EsportsReportTrigger> : stage}
        {board?.lobby && " · " + board.lobby}{board?.scorecardsOnly && " · Scorecard totals"}
        {board?.throughMatch != null && (board.scorecardsOnly ? ` · ${board.throughMatch} recorded matches` : ` · After match ${board.throughMatch}`)}
      </span>}
      {poster}
      {groups.length > 0 && <input type="search" aria-label="Search standings by team" placeholder="Search team" value={query} onChange={e => setQuery(e.target.value)}/>}
    </header>}
    {!inFeed && ordered.length > 0 && <div className={live.standingContext}>
      {pinControl}
      {pinned && <span><PushPinIcon size={15} aria-hidden="true"/>{teams.get(pin)?.name} · #{pinned.rank} · {pinned.points} pts</span>}
      {showCutline && <span>Qualification cutline · Top {cut}</span>}
    </div>}
    <div className={live.standingsGrid} data-single={groups.length === 1 || undefined}>
      {groups.map(group => {
        const rows = group.filter(row => visibleTeams.has(row.teamId));
        const range = `Ranks ${group[0].rank}–${group.at(-1)!.rank}`;
        return <section key={group[0].teamId} className={live.standingsCard} aria-label={range}>
          <div className={live.standingsScroll} tabIndex={0} role="region" aria-label={`${standingsLabel}, ${range}`}>
            <table className={live.standingsTable} data-bonus={hasBonus || undefined}>
              <caption className={hub.srOnly}>{standingsLabel}, {range}</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Team</th>
                {columns.map(column => <th key={column.key} scope="col" aria-label={column.title}><abbr title={column.title}>
                  <span className={live.statWide}>{column.label}</span>
                  <span className={live.statCompact}>{column.key === "eliminations" ? "Fin" : column.key === "wins" ? "Wins" : column.key === "bonusPoints" ? "Bon" : column.label}</span>
                </abbr></th>)}
                <th scope="col">Total <small>{pinned ? "Vs pinned" : "Vs leader"}</small></th>
              </tr></thead>
              <tbody>{rows.map(row => {
                const previous = previousRanks.get(row.teamId);
                const movement = previous === undefined ? 0 : previous - row.rank;
                const gap = reference && row.teamId !== reference.teamId ? row.points - reference.points : undefined;
                const tags = useTags ? outcomes.get(row.teamId) : undefined;
                const outcome = tags?.[0];
                const division = rankDivisions?.find(range => row.rank >= range.fromRank && row.rank <= range.toRank);
                const color = division?.color ?? (smash && row.points >= smash.points ? smash.color : undefined);
                const rowAccent = outcome ? standingOutcomeColor(outcome) : color && validStandingsBadgeColor(color) ? color : undefined;
                const finish = finishes.get(row.teamId);
                const medalRank = finish?.rank ?? (!inFeed && !daily && !board?.scorecardsOnly && row.rank > 0 && row.rank <= 3 ? row.rank : undefined);
                return <Fragment key={row.teamId}><tr className={medal.medalRow} data-medal={medalRank}
                  data-standing-team data-standing-outcome={outcome?.tone} style={rowAccent ? { '--standing-outcome':rowAccent } as CSSProperties : undefined}
                  data-pinned={pin === row.teamId || undefined} data-cutline={showCutline && cut === row.rank || undefined}>
                <td>{String(row.rank).padStart(2, '0')}{movement !== 0 && <small className={live.rankChange} aria-label={`${movement > 0 ? 'Up' : 'Down'} ${Math.abs(movement)} places`}>{movement > 0 ? '↑' : '↓'}{Math.abs(movement)}</small>}</td>
                <th scope="row"><div className={live.standingTeam}>
                  <CompetitionTeamName event={event} id={row.teamId} onInspect={onInspect}/>
                  {finish && <EventFinishBadge className={live.standingResult} rank={finish.rank} smashWinner={finish.smashWinner}/>}
                  {tags?.length && <div className={live.standingOutcomes}>{tags.map(tag => <StandingOutcomeBadge key={tag.label} outcome={tag}/>)}</div>}
                </div></th>
                {columns.map(column => {
                  const showWinCount = column.key === 'wins' && defaultWinLabel !== 'Wins' && (row.wins != null || defaultWinLabel === 'WWCD');
                  return <td key={column.key}>{showWinCount
                    ? <StandingsWinCount wins={row.wins ?? 0} booyah={defaultWinLabel === 'Booyah'}/>
                    : competitionValue(row[column.key])}</td>;
                })}
                <td className={live.standingTotal}><span className={live.standingPointsValue}>{competitionValue(row.points)}</span>
                  {pinned?.teamId === row.teamId ? <small className={live.pointGap} data-tone="pinned"><PushPinIcon size={11} aria-hidden="true"/>Pinned</small>
                    : gap !== undefined && <small className={live.pointGap} data-tone={gap > 0 ? "ahead" : gap < 0 ? "behind" : "even"}
                      aria-label={`${Math.abs(gap)} points ${gap > 0 ? "ahead of" : gap < 0 ? "behind" : "level with"} ${referenceName ?? "the reference team"}`}>
                      {gap > 0 ? "+" : gap < 0 ? "−" : ""}{competitionValue(Math.abs(gap))}
                    </small>}</td>
              </tr>
              {dividers.get(row.rank)?.map(({label,context,color}) => <tr key={`${context}:${label}`} data-standing-divider
                className={live.standingDivider} style={color && validStandingsBadgeColor(color) ? {'--division-color':color} as CSSProperties : undefined}>
                <td colSpan={columns.length+3}><div className={live.standingDividerBand}>
                  <div className={live.standingDividerLabel}><span>{context}</span><strong>{label}</strong></div>
                </div></td>
              </tr>)}
              </Fragment>;})}
              {!rows.length && <tr data-standing-empty><td colSpan={columns.length + 3}><EsportsEmptyState compact announce title="No matching teams"/></td></tr>}
              </tbody>
            </table>
          </div>
        </section>;
      })}
      {!groups.length && <EsportsEmptyState compact announce title="Standings pending" description={stage ? "No standings have been published for this stage." : undefined}/>}
    </div>
  </section>;
}

export function CompetitionSeriesCard({ event, series, showSource = false, onInspect, onInspectMatch, label, anchor, focused, hideScores }: {
  event: Competition; series: CompetitionSeries; showSource?: boolean; onInspect?: (id: string) => void; label?: string;
  onInspectMatch?: (id:string,label:string,stageId:string) => void;
  anchor?: boolean; focused?: boolean; hideScores?: boolean;
}) {
  const names = series.teamIds.map(id => event.teams.find(team => team.id === id)?.name ?? 'Team to be confirmed');
  const [first, second] = series.score;
  const confirmed = series.status === 'completed' && first !== null && second !== null;
  const winner = confirmed && first !== second ? (first > second ? 0 : 1) : undefined;
  const state = label ?? (series.status === 'completed' ? (!hideScores && confirmed && first === second ? 'Draw' : 'Final') :
    series.status === 'reported' ? 'Reported result' : series.status === 'live' ? 'Live' : 'Scheduled');
  const advantage = series.mapAdvantage?.findIndex(value => value > 0) ?? -1;
  const stage = event.stages.find(stage => stage.id === series.stageId)?.name;
  const scoreboard = <span className={seriesStyles.teams}>{series.teamIds.map((id,index) => <span key={index}
    className={seriesStyles.line} data-winner={!hideScores && index === winner || undefined}>
    <CompetitionTeamName event={event} id={id} onInspect={onInspectMatch ? onInspect : undefined}/>
    <strong>{competitionValue(hideScores || series.status === "scheduled" ? null : series.score[index])}</strong>
  </span>)}</span>;
  const context = <span className={seriesStyles.cardFoot}>
    {series.startsAt ? <time dateTime={series.startsAt}>{competitionStamp(series.startsAt)}</time> : stage && <span>{stage}</span>}
    {series.maps.length > 0 && <span>{series.maps.length} {series.maps.length === 1 ? "map" : "maps"}</span>}
  </span>;
  if (onInspectMatch) {
    const title = names.join(" vs ");
    return <article className={seriesStyles.card} data-interactive id={anchor ? "series-" + series.id : undefined}>
      <header className={seriesStyles.meta}>
        <span className={seriesStyles.state} data-live={state === "Live" || undefined}>{state}</span>
        {series.bestOf && <span>Best of {series.bestOf}</span>}
        <button className={seriesStyles.openMatch} type="button" aria-haspopup="dialog" aria-label={"Open " + title}
          onClick={() => onInspectMatch(series.id,title,series.stageId)}><ArrowUpRightIcon size={16} aria-hidden="true"/></button>
      </header>
      {scoreboard}{context}
    </article>;
  }
  return <details className={seriesStyles.card} id={anchor ? `series-${series.id}` : undefined} open={focused || undefined}>
    <summary aria-label={[names.join(' vs '), state, !hideScores && series.status !== 'scheduled' && (first !== null || second !== null)
      ? `${competitionValue(first)} to ${competitionValue(second)}` : null].filter(Boolean).join(' · ')}>
      <span className={seriesStyles.meta}>
        <span className={seriesStyles.state} data-live={state === 'Live' || undefined}>{state}</span>
        <span>{series.bestOf ? `Best of ${series.bestOf}` : 'Format pending'}</span>
        <CaretDownIcon size={17} aria-hidden="true"/>
      </span>
      {scoreboard}{context}
    </summary>
    <div className={seriesStyles.detail}>
      {hideScores ? <p>Scores are hidden. Use the score toggle to reveal the result.</p> : <>
      {advantage >= 0 && <p>{names[advantage]} started with {series.mapAdvantage?.[advantage]} map {series.mapAdvantage?.[advantage] === 1 ? 'win' : 'wins'}.</p>}
      {series.veto?.length ? <section aria-label="Map veto"><h3>Map veto</h3><ol>{series.veto.map((step,index) => <li key={index}>{step}</li>)}</ol></section> : null}
      {series.maps.length > 0 ? <ol className={seriesStyles.maps} aria-label="Map scores">
        {series.maps.map((map,index) => <li key={map.id}>
          <span className={seriesStyles.mapNumber}>{String(index+1).padStart(2,'0')}</span>
          <div><strong>{event.game === 'cs2' ? map.name.replace(/^de_/, '').replace(/^./, char => char.toUpperCase()) : map.name}</strong><small>{[map.mode, map.winnerId ? `${event.teams.find(team => team.id === map.winnerId)?.name ?? 'Team'} won` :
            map.status === 'live' ? 'Live' : 'Result pending'].filter(Boolean).join(' · ')}</small>
          {map.agentPicks?.map(pick => {
            const player = event.teams.find(team => team.id === pick.teamId)?.roster.find(player => player.id === pick.playerId);
            return player && <small key={`${pick.teamId}:${pick.playerId}`}>{player.name} · {pick.agent}</small>;
          })}</div>
          <span className={seriesStyles.mapScore} aria-label={`${names[0]} ${competitionValue(map.score[0])}, ${names[1]} ${competitionValue(map.score[1])}`}>
            {competitionValue(map.score[0])} : {competitionValue(map.score[1])}
          </span>
          {map.roundWinners?.length ? <section className={seriesStyles.rounds} aria-label={`${map.name} round winners`}>
            <small>Recorded rounds · A {names[0]} · B {names[1]}</small>
            <ol>{map.roundWinners.map((winner,index) => <li key={index} data-side={winner === series.teamIds[0] ? "a" : "b"}>
              <span aria-hidden="true">{index+1}<strong>{winner === series.teamIds[0] ? "A" : "B"}</strong></span>
              <span className={hub.srOnly}>Round {index+1}, {winner === series.teamIds[0] ? names[0] : names[1]}</span>
            </li>)}</ol>
          </section> : null}
        </li>)}
      </ol> : <p>Map scores are pending.</p>}
      {(onInspect || showSource) && <footer className={seriesStyles.links}>
        {onInspect && series.teamIds.map((id,index) => id && <button key={id} type="button" onClick={() => onInspect(id)}>{names[index]} roster</button>)}
        {showSource && <a href={series.sourceUrl} target="_blank" rel="noopener noreferrer">Match source<ArrowUpRightIcon size={14} aria-hidden="true"/></a>}
      </footer>}
      </>}
    </div>
  </details>;
}

export function CompetitionSeriesList({ event, series = event.series, onInspect, onInspectMatch, focused, hideScores }: {
  event: Competition; series?: Competition['series']; onInspect?: (id: string) => void;
  onInspectMatch?: (id:string,label:string,stageId:string) => void; focused?: string; hideScores?: boolean;
}) {
  return <section className={archive.panel}><header className={archive.panelHeader}>
    <h2>{event.format === 'codm' ? 'Series & modes' : 'Series results'}</h2><span>{series.length} series</span>
  </header>{series.length > 0 ? <div className={seriesStyles.grid}>{series.map(match =>
    <CompetitionSeriesCard key={match.id} event={event} series={match} onInspect={onInspect} onInspectMatch={onInspectMatch}
      showSource anchor focused={focused === match.id} hideScores={hideScores}/>)}</div>
    : <EsportsEmptyState title="No series yet" description="No series have been published for this stage."/>}</section>;
}

export function CompetitionBroadcast({ event, stageId, matchId, airedOn, deferVideo = false, asOf, exactDay, matchday, matchdayStatus, replayOnly, deferRecording }: {
  event: Competition; stageId?: string | null; matchId?: string | null; airedOn?: string; deferVideo?: boolean; asOf?: number;
  exactDay?: string; matchday?: boolean; matchdayStatus?: string; replayOnly?: boolean; deferRecording?: boolean;
}) {
  const [selected, setSelected] = useState("");
  const [playing, setPlaying] = useState(false);
  const channelMatchesDay = !exactDay || Boolean(asOf && esportsIsoDay(asOf) === exactDay);
  const broadcasts = (event.broadcasts ?? []).filter(row => (replayOnly ? row.kind === 'recording' : row.kind !== 'trailer') && (!stageId || !row.stageId || row.stageId === stageId)
    && (!matchId || !row.matchId || row.matchId === matchId)
    && (!exactDay || (row.kind === "channel" ? channelMatchesDay : (row.airedOn ?? (row.startsAt ? esportsIsoDay(row.startsAt) : undefined)) === exactDay)
      || Boolean(matchId && row.matchId === matchId)));
  const exactMatch = matchId ? broadcasts.find(row => row.matchId === matchId) : undefined;
  const exactDate = airedOn ? broadcasts.find(row => (row.airedOn ?? (row.startsAt ? esportsIsoDay(row.startsAt) : undefined)) === airedOn) : undefined;
  const byDay = broadcasts.filter(row => row.airedOn).sort((left, right) => (left.airedOn ?? "").localeCompare(right.airedOn ?? ""));
  const channel = broadcasts.find(row => row.kind === "channel" && row.stageId === stageId) ?? broadcasts.find(row => row.kind === "channel");
  const liveBroadcast = matchdayStatus === "Live now" ? broadcasts.find(row => row.kind === "live"
    && (!row.airedOn || row.airedOn === airedOn) && (!row.startsAt || (asOf !== undefined && Date.parse(row.startsAt) <= asOf))) ?? channel : undefined;
  const upcoming = airedOn ? byDay.find(row => row.airedOn && row.airedOn > airedOn) : undefined;
  const mostRecentDay = byDay.findLast(row => row.kind === "recording")?.airedOn;
  const latest = mostRecentDay ? byDay.find(row => row.kind === "recording" && row.airedOn === mostRecentDay) : undefined;
  const preferredFallback = matchday && !event.lifecycle?.matchLive ? latest ?? channel : channel ?? latest;
  const broadcast = broadcasts.find(row => row.id === selected) ?? liveBroadcast ?? exactMatch ?? exactDate
    ?? (deferVideo ? upcoming ?? preferredFallback : undefined)
    ?? broadcasts.find(row => stageId && row.stageId === stageId) ?? broadcasts[0];
  const embed = broadcast && broadcastEmbed(broadcast.url, deferVideo && playing, broadcast.startSeconds);
  const scheduledStart = broadcast?.kind === "live" && broadcast.startsAt && asOf && Date.parse(broadcast.startsAt) > asOf
    ? broadcast.startsAt : null;
  const providerLabel = embed?.provider ?? (broadcast?.kind === "channel" ? "Official channel" : "Open broadcast");
  const linkLabel = embed ? `Open on ${providerLabel}` : providerLabel;
  const link = broadcast && (matchday ? <EsportsEditorialLink href={broadcastWatchUrl(broadcast.url,broadcast.startSeconds)} newTab>{linkLabel}</EsportsEditorialLink>
    : <a className={viewer.watchLink}
    data-archive={!deferVideo || undefined} href={broadcastWatchUrl(broadcast.url,broadcast.startSeconds)} target="_blank" rel="noopener noreferrer">
      {linkLabel}<ArrowUpRightIcon size={15} aria-hidden="true"/>
    </a>);
  const picker = broadcasts.length > (matchday ? 0 : 1) && <EsportsSelect label="Broadcast" value={broadcast?.id ?? ""} onValueChange={setSelected}
    disabled={broadcasts.length === 1}
    menuAppearance="profile" options={broadcasts.map(row => ({ value: row.id, label: [...new Set([row.title,row.language,
      row.feed === "map" ? "Map feed" : row.feed === "team-pov" ? "Team POV" : row.feed === "main" ? "Main feed" : undefined].filter(Boolean))].join(" · ") }))}/>;
  const emptyPlayer = <EsportsEmptyState title={broadcast ? "Watch on the source site" : replayOnly ? "No replay yet" : "No broadcast yet"}
    description={!broadcast && exactDay ? "No video has been published for this day." : undefined}
    icon={<BroadcastIcon size={24}/>} action={matchday && link}/>;
  const showPlayer = !deferVideo || playing || matchday && !replayOnly && !scheduledStart
    && !(deferRecording && broadcast?.kind === "recording");
  const player = embed && broadcast ? <div className={live.player}>
    {showPlayer ? <iframe key={broadcast.id} loading="lazy" src={embed.src}
      title={`${event.name} · ${broadcast.title}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
      : <div className={viewer.broadcastPlay}>
        {event.media?.bannerSrc && <EsportsArtworkImage className={viewer.broadcastStill}
          src={event.media.bannerSrc} alt="" fill sizes="(max-width: 760px) 94vw, 64vw"/>}
        <button type="button" className={viewer.broadcastLaunch} onClick={() => { setSelected(broadcast.id); setPlaying(true); }}>
          <span className={viewer.broadcastLaunchIcon}><PlayIcon size={20} weight="fill" aria-hidden="true"/></span>
          <span className={viewer.broadcastLaunchLabel}>
            {scheduledStart ? "Open scheduled stream" : broadcast.kind === "recording" ? "Watch replay" : "Open player"}
          </span>
        </button>
      </div>}
  </div> : matchday ? <div className={live.player} data-unavailable>{emptyPlayer}</div> : emptyPlayer;

  if (matchday) {
    const status = broadcast?.kind === "recording" || scheduledStart ? undefined : matchdayStatus;
    return <section className={live.broadcast} data-replay={replayOnly || undefined} aria-label="Event broadcast">
      <header className={live.broadcastHeader}>
        <div><h2>{replayOnly || broadcast?.kind === "recording" ? "Replay" : "Livestream"}</h2>
          {scheduledStart ? <p className={matchdayStyles.broadcastStatus}><time dateTime={scheduledStart}>Starts {competitionStamp(scheduledStart)}</time></p>
            : status ? <p className={matchdayStyles.broadcastStatus} data-live={status === "Live now" || undefined}>{status}</p>
            : broadcast?.channelName && <p className={matchdayStyles.feedTag}><BroadcastIcon size={15} weight="bold" aria-hidden="true"/>{broadcast.channelName}</p>}
        </div>
        {picker && <div className={matchdayStyles.broadcastPicker}>{picker}</div>}
      </header>
      {player}
      {broadcast && <footer className={`${live.broadcastFooter} ${matchdayStyles.streamFooter}`}>
        <span className={matchdayStyles.streamTitle}><strong>{broadcast.title}</strong></span>
        {embed && link}
      </footer>}
    </section>;
  }

  return <section className={deferVideo ? viewer.watchCard : live.broadcast} aria-label="Event broadcast">
    <header className={deferVideo ? viewer.watchHeader : live.broadcastHeader}>
      <div><h2>{deferVideo ? "Watch" : "Livestream & recordings"}</h2>{broadcast && <p>{broadcast.title}</p>}</div>
      {link}
    </header>
    {(picker || scheduledStart) && <div className={viewer.watchControls}>
      {picker}
      {scheduledStart && <p><time dateTime={scheduledStart}>{competitionStamp(scheduledStart)}</time></p>}
    </div>}
    {player}
  </section>;
}

export function CompetitionSources({ event, checkedAt }: { event: Competition; checkedAt: string }) {
  return <EventSources sources={event.sources} facts={[
    ['Event dates',competitionDates(event)], ['Sources checked',<time key="checked" dateTime={checkedAt}>{competitionStamp(checkedAt)}</time>],
    ['Available data',event.coverage === 'calendar' ? 'Schedule' : event.coverage === 'complete' ? 'Full event record' : 'Partial event record'],
  ]}>
    {event.missing.length > 0 && <p>Awaiting source data for {event.missing.join(' · ')}.</p>}
  </EventSources>;
}
