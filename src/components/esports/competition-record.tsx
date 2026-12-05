"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, CoinsIcon, MedalIcon, TrophyIcon, UsersThreeIcon, XIcon } from '@phosphor-icons/react';
import type { Competition, CompetitionAward } from '@/lib/esports/competition';
import type { GameDisplaySettings } from '@/lib/esports/game-display';
import { competitionAwardRecipient, competitionPublicAwards, competitionRoster } from '@/lib/esports/competition-roster';
import { competitionTopEliminators } from '@/lib/esports/competition-overview';
import { competitionShowsTeamFlags } from '@/lib/esports/team-nationality';
import { competitionDayBoards, competitionMatchDate, competitionStageBoards } from '@/lib/esports/competition-standings';
import type { EventNewsEntry } from '@/lib/esports/types';
import { formatEsportsDate } from '@/lib/esports/date-time';
import { matchMapArtwork } from '@/lib/esports/match-map-artwork';
import type { EsportsViewerLocation } from '@/lib/esports/viewer-location';
import { EventAwards, EventPodium, type EventAwardView } from './completed-event-results';
import { EventTrailers } from './event-trailers';
import { youtubeVideoId } from '@/lib/esports/youtube';
import { CompetitionBanner, CompetitionBroadcast, CompetitionSeriesList, CompetitionSources, CompetitionStandings, CompetitionTable, CompetitionTeamName, competitionDates, competitionStamp, competitionValue } from './competition-presentation';
import { EsportsEventNavigation } from './esports-event-navigation';
import { EventRoster } from './event-archive';
import { EventNews } from './event-news';
import { EsportsSelect } from './esports-select';
import { EsportsArtworkImage } from './esports-artwork-image';
import { ChampionRush, dismissTeamDialogOnBackdrop } from './bgmi-showdown';
import {competitionListingCategory,competitionPayoutLabel,competitionPrizeLabel} from '@/lib/esports/competition-listing';
import {competitionInrAmount,competitionInrQuote,convertedCompetitionPrize,readCompetitionPrize} from '@/lib/esports/competition-prizes';
import {formatPrize} from '@/lib/esports/prize-currency';
import {PrizeCurrencyToggle,usePrizeCurrency} from './prize-currency';
import { competitionSections, eventSections, type EventSection } from '@/lib/esports/event-sections';
import { CompetitionEventMasthead } from './competition-event-masthead';
import { CompetitionReplayFeed } from './competition-replay-feed';
import { CompetitionPlayerStats } from './competition-player-stats';
import { CompetitionProgression } from './competition-progression';
import { useEsportsPreference } from './use-esports-preference';
import { EsportsShareLink } from './esports-share-link';
import { EventOverviewPanel } from './event-overview-section';
import { EsportsEmptyState } from './esports-empty-state';
import { CompetitionEventScoring } from './event-scoring';
import { CompetitionReportDialog, type CompetitionReport, type EntityReport } from './competition-report-dialog';
import { EsportsReportTrigger } from './esports-report-trigger';
import { EsportsContentSkeleton } from './esports-content-skeleton';
import eventLayout from './competition-event-layout.module.css';
import archive from './event-archive.module.css';
import live from './bgmi-live-feed.module.css';

function Panel({ title, children, note, id, map, game }: { title: string; children: ReactNode; note?: string; id?: string; map?: string; game?: Competition['game'] }) {
  const artwork = game && map ? matchMapArtwork(game, map) : undefined;
  return <section id={id} className={archive.panel}><header className={archive.panelHeader}>
    {artwork && <div className={eventLayout.matchOverlay} aria-hidden="true">
      <EsportsArtworkImage src={artwork.src} alt="" width={960} height={300} style={{objectPosition:`center ${artwork.focus}`}}/>
    </div>}
    <h2>{title}</h2>{note && <span>{note}</span>}
  </header>{children}</section>;
}

function PagedTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  const [page, setPage] = useState(0), count = Math.max(1, Math.ceil(rows.length / 40)), active = Math.min(page, count - 1);
  return <><CompetitionTable caption={caption} columns={columns} rows={rows.slice(active * 40, active * 40 + 40)}/>{count > 1 && <div className={archive.pagination}><button type="button" aria-label="Previous rows" disabled={!active} onClick={() => setPage(active - 1)}><CaretLeftIcon size={16}/></button><span aria-live="polite">Page {active + 1} of {count}</span><button type="button" aria-label="Next rows" disabled={active + 1 === count} onClick={() => setPage(active + 1)}><CaretRightIcon size={16}/></button></div>}</>;
}

export function CompetitionRecordView({ event, checkedAt, now, preview = false, activeTab = 'overview', initialMatchId, news = [], sharedLayout = false, sections, display, viewerLocation, overviewContent }: { event: Competition; checkedAt: string; now?: number; preview?: boolean; activeTab?: string; initialMatchId?: string; news?: EventNewsEntry[]; sharedLayout?: boolean; sections?: EventSection[]; display?: GameDisplaySettings; viewerLocation?: EsportsViewerLocation; overviewContent?: ReactNode }) {
  const category = competitionListingCategory({ published: event, checkedAt });
  const pastEvent = sharedLayout && !preview && category === 'past';
  const matchdayTab = sharedLayout && !preview && activeTab === 'matches' && (pastEvent || category === 'ongoing');
  const initialScorecard = initialMatchId ? event.brMatches.find(match => match.id === initialMatchId) : undefined;
  const initialBoard = initialMatchId && !initialScorecard ? event.matchStandings?.find(match => match.id === initialMatchId) : undefined;
  const initialMatch = initialScorecard || initialBoard || event.fixtures?.find(match => match.id === initialMatchId) || event.series.find(match => match.id === initialMatchId);
  const initialStage = initialMatch?.stageId ?? event.stages.find(item => item.id === viewerLocation?.stage)?.id;
  const [previewTab, setPreviewTab] = useState(activeTab), [stage, setStage] = useState(initialStage ?? ''),
    [matchId, setMatchId] = useState(initialMatch?.id ?? ''), [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [matchDay, setMatchDay] = useState(initialScorecard ? competitionMatchDate(initialScorecard) : viewerLocation?.day ?? '');
  const initialTeam = !preview && !matchdayTab && event.teams.find(team => team.id === viewerLocation?.team);
  const [report,setReport] = useState<CompetitionReport | undefined>(
    initialTeam ? {teamId:initialTeam.id,stageId:initialStage ?? "",label:initialTeam.name} : undefined);
  const [loadingTab, setLoadingTab] = useState<EventSection | null>(null);
  const [tabPending, startTabTransition] = useTransition();
  const [matchView, setMatchView] = useState<'all'|'schedule'|'results'|'vods'>('all');
  const [spoilers, setSpoilers] = useEsportsPreference('hide-series-spoilers');
  const router = useRouter(), pathname = usePathname(), dialog = useRef<HTMLDialogElement>(null);
  const visible = sections ?? (sharedLayout ? competitionSections(event, news.length > 0, display?.hiddenSections) : undefined);
  const tab = preview ? (!visible || visible.some(section => section === previewTab) ? previewTab : 'overview') : activeTab;
  function navigateTab(section: EventSection) {
    const params = new URLSearchParams({tab:section});
    if (stage) params.set("stage",stage);
    if (section === "matches" && matchDay) params.set("day",matchDay);
    setLoadingTab(section);
    startTabTransition(() => router.push(`?${params}`, { scroll:false }));
  }
  useEffect(() => {
    if (preview || event.lifecycle?.phase !== 'ongoing') return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 60000);
    return () => window.clearInterval(timer);
  }, [preview, event.lifecycle?.phase, router]);
  const inspect = (id: string, stageId = stage) => {
    if (preview) { setSelectedTeam(id); dialog.current?.showModal(); }
    else setReport({teamId:id,stageId,label:event.teams.find(team => team.id === id)?.name});
  };
  const inspectStanding = (stageId: string) => (id:string) => inspect(id,stageId);
  const inspectEntity = preview ? undefined : (entity:EntityReport) => setReport({entity});
  const inspectStage = (id:string, label:string) => inspectEntity?.({kind:"stage",id,label});
  const reportMatch = (id:string, label:string, stageId:string) => inspectEntity?.({kind:"match",id,label,stageId});
  const matchTitle = (id:string, label:string, stageId:string) => inspectEntity
    ? <EsportsReportTrigger label={"Open " + label} onClick={() => reportMatch(id,label,stageId)}>{label}</EsportsReportTrigger> : label;
  function playerName(teamId: string, playerId: string, stageId?: string) {
    const player = event.teams.find(team => team.id === teamId)?.roster.find(player => player.id === playerId);
    return inspectEntity && player ? <EsportsReportTrigger onClick={() => inspectEntity({
      kind:"player",id:player.id,teamId,label:player.name,stageId,
    })}>{player.name}</EsportsReportTrigger> : player?.name ?? "Player";
  }
  function awardRecipient(award: CompetitionAward) {
    const teamId = award.recipientTeamId;
    if (!inspectEntity || !teamId || !award.recipientPlayerId) return null;
    const player = event.teams.find(team => team.id === teamId)?.roster.find(player => player.id === award.recipientPlayerId);
    return player ? <EsportsReportTrigger label={`View ${player.name} stats`} onClick={() => inspectEntity({
      kind:"player",id:player.id,teamId,label:player.name,
    })}>{player.name}</EsportsReportTrigger> : null;
  }
  const roster = event.teams.find(t => t.id === selectedTeam);
  const team = (id: string | null) => event.teams.find(t => t.id === id)?.name ?? 'TBD';
  const stageName = (id: string) => event.stages.find(s => s.id === id)?.name ?? 'Published stage';
  const selected = (id: string) => !stage || stage === id;
  const legacyMatches = tab === 'matches' && !matchdayTab;
  const stageMatches = legacyMatches ? event.brMatches.filter(m => selected(m.stageId)) : [];
  const matchDays = Array.from(new Set(stageMatches.map(competitionMatchDate).filter(Boolean))).sort();
  const selectedDay = matchDays.includes(matchDay) ? matchDay : '';
  const br = selectedDay ? stageMatches.filter(match => competitionMatchDate(match) === selectedDay) : stageMatches;
  const boards = legacyMatches ? (event.matchStandings ?? []).filter(m => selected(m.stageId)) : [];
  const chosen = br.find(m => m.id === matchId) ?? br.at(-1), board = boards.find(b => b.id === matchId) ?? boards.at(-1);
  const fixturesById = new Map(event.fixtures?.map(fixture => [fixture.id, fixture]));
  const boardMatch = board && fixturesById.get(board.id)?.match;
  const matchDate = chosen ? competitionMatchDate(chosen) : '';
  const dailyBoards = legacyMatches && matchDate && chosen ? competitionDayBoards(event, chosen.stageId, matchDate) : [];
  const top = tab === 'awards' ? competitionTopEliminators(event) : [];
  const defaultStage = event.lifecycle?.stageId ?? event.standings.at(-1)?.stageId ?? event.stages.at(-1)?.id;
  const boardStage = stage || defaultStage;
  const stageBoards = tab === 'overview' && boardStage ? competitionStageBoards(event, boardStage) : [];
  const podiumBoards = tab === 'overview' && defaultStage && event.podium?.length ? competitionStageBoards(event, defaultStage) : [];
  const awardTeams = event.teams.map(row => ({ id: row.id, team: row.name, countryCode:row.countryCode,
    logoSrc:event.media?.teamLogos?.[row.id], logoBackground:row.logoBackground }));
  const podiumTeams = awardTeams.filter(team => event.podium?.some(place => place.teamId === team.id)).map(team => ({
    ...team, points:podiumBoards.flatMap(board => board.rows).find(row => row.teamId === team.id)?.points,
  }));
  const showFlags = competitionShowsTeamFlags(event);
  const awards = tab === 'awards' ? competitionPublicAwards(event) : [];
  const awardRows = awards.map((row, index): EventAwardView => ({ ...row.presentation, id:row.presentation?.id ?? `award-${index}`,
    title:row.title, playerName:competitionAwardRecipient(event,row), teamId:row.recipientTeamId, photoSrc:row.photoSrc, description:row.description }));
  const awardsById = new Map(awardRows.map((row,index) => [row.id,awards[index]]));
  const prizeCurrency = event.prizeBreakdown?.currency;
  const { showInr } = usePrizeCurrency();
  const quote = competitionInrQuote(event);
  const awardCurrency = prizeCurrency ?? readCompetitionPrize(event.prizePool)?.currency ?? 'INR';
  const awardCash = (amount: number) => showInr && quote?.currency === awardCurrency
    ? competitionInrAmount(amount, quote.rate) : awardCurrency === 'INR' || awardCurrency === 'USD' || awardCurrency === 'CNY'
      ? formatPrize(amount, awardCurrency) : competitionPayoutLabel(amount, awardCurrency);
  const prizeLabel = (value: string | null) => (showInr && convertedCompetitionPrize(value, quote)) || competitionPrizeLabel(value);
  const payoutLabel = (amount: number) => showInr && quote && prizeCurrency === quote.currency
    ? competitionInrAmount(amount, quote.rate) : competitionPayoutLabel(amount, prizeCurrency);
  const payoutStages = tab === 'prizes' ? [{ id: undefined, name: 'Overall placements' }, ...event.stages]
    .map(item => ({...item, payouts:event.prizeBreakdown?.payouts?.filter(row => row.stageId === item.id) ?? []}))
    .filter(item => item.payouts.length > 0) : [];
  const awardCategories = event.prizeBreakdown?.awardCategories ?? [];
  const archiveCurrency = prizeCurrency === 'USD' || prizeCurrency === 'CNY' ? prizeCurrency : 'INR';
  const mode = event.lifecycle?.phase === 'upcoming' || event.status === 'upcoming' ? 'upcoming'
    : event.lifecycle?.phase === 'ongoing' || event.status === 'ongoing' ? 'ongoing' : 'completed';
  const status = event.status === 'cancelled' || event.lifecycle?.phase === 'cancelled' ? 'Cancelled'
    : event.lifecycle?.matchLive ? 'Live now' : event.lifecycle?.phase === 'schedule-ended' ? 'Results pending'
      : mode === 'ongoing' ? 'Ongoing' : mode === 'upcoming' ? 'Upcoming' : event.status === 'completed' ? 'Completed' : 'Event record';
  const tabs = eventSections.filter(([id]) => !visible || visible.includes(id));
  const decidedMatches = new Set(legacyMatches ? [...stageMatches, ...boards,
    ...event.series.filter(series => series.status === 'completed' || series.status === 'reported')].map(match => match.id) : []);
  const scheduled = legacyMatches ? (event.fixtures ?? []).filter(fixture => selected(fixture.stageId) && !decidedMatches.has(fixture.id)) : [];
  const hasFixtureLinks = scheduled.some(fixture => fixture.broadcastUrl || fixture.resultImageUrl || fixture.teamListImageUrl);
  const scheduleRows: ReactNode[][] = scheduled.length
    ? scheduled.map(fixture => [
      matchTitle(fixture.id,fixture.cancelled ? `${fixture.label} · Cancelled` : fixture.label,fixture.stageId),
      fixture.startsAt ? competitionStamp(fixture.startsAt) : 'Time awaiting confirmation',
      ...(hasFixtureLinks ? [<span className={eventLayout.fixtureLinks} key={fixture.id}>
        {fixture.broadcastUrl && <a href={fixture.broadcastUrl} target="_blank" rel="noopener noreferrer">Broadcast</a>}
        {fixture.resultImageUrl && <a href={fixture.resultImageUrl} target="_blank" rel="noopener noreferrer">Result graphic</a>}
        {fixture.teamListImageUrl && <a href={fixture.teamListImageUrl} target="_blank" rel="noopener noreferrer">Team list</a>}
      </span>] : []),
    ]) : legacyMatches ? event.series.filter(series => selected(series.stageId) && (series.status === 'scheduled' || series.status === 'live'))
      .map(series => [matchTitle(series.id,`${team(series.teamIds[0])} vs ${team(series.teamIds[1])}`,series.stageId), series.startsAt ? competitionStamp(series.startsAt) : 'Time awaiting confirmation']) : [];
  const showBroadcast = (matchView === 'all' || matchView === 'vods') && (!sharedLayout ||
    Boolean(event.broadcasts?.some(row => matchView === 'vods' ? row.kind === 'recording' : row.kind !== 'trailer')));
  const trailers = tab === 'overview' ? event.broadcasts?.flatMap(row => {
    const videoId = row.kind === 'trailer' ? youtubeVideoId(row.url) : null;
    return videoId ? [{ id: row.id, videoId, channelName: row.channelName ?? '', title: row.title, language: row.language ?? 'Trailer',
      kind: 'trailer' as const, provider: 'youtube' as const }] : [];
  }) : undefined;
  const changeStage = (value: string) => {setStage(value==='all'?'':value);setMatchId('');setMatchDay('');};
  const overviewStageFilter = event.stages.length > 1 && <EsportsSelect label="Stage" menuAppearance="profile" value={boardStage ?? ''}
    options={event.stages.map(item => ({value:item.id,label:item.name}))} onValueChange={changeStage}/>;
  const showSchedule = (matchView === 'all' || matchView === 'schedule') && (!sharedLayout || scheduleRows.length > 0);
  const showResults = matchView === 'all' || matchView === 'results';
  const listedSeries = event.series.filter(item => selected(item.stageId) &&
    (matchView === 'all' || matchView === 'results' && (item.status === 'completed' || item.status === 'reported')));
  const sectionLayout = sharedLayout && !preview ? eventLayout.framedSections : eventLayout.sections;
  const masthead = <CompetitionEventMasthead event={event} status={status} gameLabel={display?.displayName}
    showPrizeControl={tab === 'overview'} saveToCalendar={!preview && category !== 'past'}
    shareHref={!preview ? `${pathname}?${new URLSearchParams({tab:'overview',...(boardStage && {stage:boardStage})})}` : undefined}/>;
  const matches = legacyMatches && <div className={sectionLayout}>
    <div className={eventLayout.filters} role="group" aria-label="Match view">
      {(["all","schedule","results","vods"] as const).map(value => <button type="button" key={value} aria-pressed={matchView === value}
        onClick={() => setMatchView(value)}>{({all:"All",schedule:"Schedule",results:"Results",vods:"VODs"})[value]}</button>)}
      {event.format !== 'battle-royale' && <button type="button" aria-pressed={spoilers === 'on'} onClick={() => setSpoilers(spoilers === 'on' ? '' : 'on')}>Hide spoilers</button>}
    </div>
    {(showBroadcast || showSchedule) && <div className={`${eventLayout.matchWatch}${showBroadcast && showSchedule ? ` ${live.watchGrid}` : ''}`}>
    {showBroadcast && <CompetitionBroadcast key={`${matchView}:${chosen?.id ?? matchId}`} event={event} replayOnly={matchView === 'vods'}
      stageId={stage || (matchView === 'vods' ? undefined : chosen?.stageId)} matchId={matchView === 'vods' ? undefined : chosen?.id ?? matchId} airedOn={matchDate}/>}
    {showSchedule && <Panel id="match-schedule" title="Match schedule" note={competitionDates(event)}>
      <PagedTable caption="Published match schedule" columns={hasFixtureLinks ? ['Match', 'Starts', 'Links'] : ['Match', 'Starts']} rows={scheduleRows}/>
      {!scheduleRows.length && <EsportsEmptyState title="Schedule pending" description="Match start times have not been published."/>}
    </Panel>}
  </div>}
    {listedSeries.length > 0 && <CompetitionSeriesList event={event} series={listedSeries} onInspect={inspect}
      onInspectMatch={inspectEntity && reportMatch} focused={initialMatchId} hideScores={spoilers === 'on'}/>}
    {showResults && br.length > 0 && <Panel id={initialBoard ? undefined : 'match-scorecard'} title="Match scorecards"
      note={matchDate ? formatEsportsDate(matchDate) : undefined} game={event.game} map={chosen?.map}><div className={archive.filters}>
      {matchDays.length > 1 && <EsportsSelect label="Day" value={selectedDay || 'all'} options={[
        { value: 'all', label: 'All days' }, ...matchDays.map(date => ({ value: date, label: formatEsportsDate(date) })),
      ]} onValueChange={date => { setMatchDay(date); setMatchId(''); }}/>}
      <EsportsSelect label="Match" value={chosen?.id ?? ''} onValueChange={setMatchId} options={br.map((m,i)=>({value:m.id,label:stageName(m.stageId)+' · '+m.map+' · '+(m.number?'Match '+m.number:'Scorecard '+(i+1))}))}/>
      {chosen && inspectEntity && <EsportsReportTrigger onClick={() => reportMatch(chosen.id,chosen.map,chosen.stageId)}>Open scorecard</EsportsReportTrigger>}
      </div>{chosen && <CompetitionTable caption="Actual finishing placements" columns={['Place', 'Team', 'Eliminations', 'Points']} rows={[...chosen.results].sort((a, b) => a.placement - b.placement).map(r => [r.placement, <CompetitionTeamName key={r.teamId} event={event} id={r.teamId} onInspect={inspectStanding(chosen.stageId)}/>, r.eliminations, competitionValue(r.points)])}/>}</Panel>}
    {showResults && dailyBoards.length > 0 && <Panel title={`Standings after ${formatEsportsDate(matchDate)}`}>
      {dailyBoards.map((dailyBoard, index) => <CompetitionStandings key={dailyBoard.lobby ?? index}
        event={event} board={dailyBoard} daily display={display} onInspect={inspectStanding(dailyBoard.stageId)}
        onInspectStage={inspectEntity && inspectStage}/>)}
    </Panel>}
    {showResults && boards.length > 0 && <Panel id={initialBoard || !br.length ? 'match-scorecard' : undefined} title="Match points tables" note="Ranked by points"
      game={event.game} map={board?.map}>
      <div className={archive.filters}><EsportsSelect label="Scoreboard" value={board?.id ?? ''} onValueChange={setMatchId} options={boards.map((b,i)=>{
        const number=fixturesById.get(b.id)?.match?.number;
        return {value:b.id,label:[stageName(b.stageId),number ? `Match ${number}` : `Scoreboard ${i+1}`,b.map].join(' · ')};
      })}/>{board && inspectEntity && <EsportsReportTrigger onClick={() => reportMatch(board.id,board.map,board.stageId)}>Open scorecard</EsportsReportTrigger>}</div>
      {board?.winnerTeamId && <p className={archive.coverageNote}>Winner · {team(board.winnerTeamId)}</p>}
      {board && <CompetitionTable caption={boardMatch ? `Match ${boardMatch.number} points table` : 'Match points table'} columns={['Rank', 'Team', 'Placement points', 'Eliminations', 'Total']}
        rows={board.rows.toSorted((a,b) => a.scoreboardRank-b.scoreboardRank).map(r => [r.scoreboardRank,
          <CompetitionTeamName key={r.teamId} event={event} id={r.teamId} onInspect={inspectStanding(board.stageId)}/>,r.placementPoints,r.eliminations,r.points])}/>}
    </Panel>}
    {showResults && !br.length && !boards.length && !listedSeries.length && <Panel title="Match results">
      <EsportsEmptyState title="Scorecards pending" description="Match results have not been published."/></Panel>}
    {matchView === 'schedule' && !showSchedule && <Panel title="Match schedule"><EsportsEmptyState title="No upcoming matches" description="There are no published fixtures for this stage."/></Panel>}
    {matchView === 'vods' && !showBroadcast && <Panel title="VODs"><EsportsEmptyState title="No recordings yet"/></Panel>}
  </div>;

  return <>
    {!preview && !sharedLayout && <CompetitionBanner event={event} checkedAt={checkedAt}/>}
    <div className={live.page} data-detail="true" data-event-detail-root data-competition-record={event.id}
      data-shared-event-layout={sharedLayout || undefined}>
      {!preview && <EsportsEventNavigation event={{ game: event.game, slug: event.id }} activeTab={tab} sections={visible} mode={mode}
        identity={{ game: event.game, name: event.name, logo: event.media?.logoSrc, logoVariants: event.media?.logoVariants,
          gameLabel: display?.displayName, status, primaryHeading: tab !== 'overview' }} onTabNavigate={navigateTab}/>}
      {preview && (sharedLayout || tab === 'overview' ? masthead :
        <header data-event-heading className={live.heading}><div><h1>{event.name}</h1></div><div className={live.checkpoint}><time dateTime={checkedAt}>{competitionStamp(checkedAt)}</time><span>{status}</span></div></header>)}
      {!preview && !sharedLayout && tab === 'overview' && <div className={eventLayout.filters}>
        <EsportsShareLink label="Share event view" href={`${pathname}?${new URLSearchParams({tab:'overview',...(boardStage && {stage:boardStage})})}`}/>
      </div>}
      {preview && <nav className={sharedLayout ? eventLayout.previewNav : archive.segmented} aria-label="Event preview sections">{tabs.map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setPreviewTab(id)}>{label}</button>)}</nav>}
      {tabPending && loadingTab !== tab ? <EsportsContentSkeleton
        label={`Loading ${tabs.find(([id]) => id === loadingTab)?.[1]?.toLowerCase() ?? 'event section'}`}
        variant={loadingTab === 'matches' ? 'feed' : loadingTab === 'statistics' || loadingTab === 'prizes' ? 'table' : 'cards'}/> : <>
      {!matchdayTab && event.stages.length > 1 && tab === 'matches' && <div className={
        sharedLayout && !preview ? `${eventLayout.filters} ${eventLayout.matchFilters}` : eventLayout.filters}>
        <EsportsSelect label="Stage" menuAppearance="profile" value={stage || 'all'} onValueChange={changeStage}
          options={[{value:'all',label:'All stages'},...event.stages.map(s=>({value:s.id,label:s.name}))]}/>
      </div>}
      {tab === 'overview' && <div className={sectionLayout}>
        {!preview && sharedLayout && masthead}
        {event.status === 'completed' && !!event.podium?.length && podiumTeams.length > 0 &&
          <EventPodium showFlags={showFlags} event={{ podium:event.podium, prizeCurrency:archiveCurrency, checkpoint:{ teams:podiumTeams,
            stage:defaultStage ? stageName(defaultStage) : '', stageMatchCount:podiumBoards[0]?.throughMatch ?? 0 } }}
            onTeamClick={row => inspect(row.id,defaultStage)}/>}
        {stageBoards.length > 0 ? stageBoards.map((board, index) => <CompetitionStandings key={board.lobby ?? index}
          event={event} board={board} display={display} compact layout="overview" filters={index === 0 && overviewStageFilter}
          onInspect={inspectStanding(board.stageId)}/>) : overviewStageFilter &&
          <EventOverviewPanel title="Points table" action={overviewStageFilter}><EsportsEmptyState title="Standings pending" description="No standings have been published for this stage." icon={<TrophyIcon size={24}/>}/></EventOverviewPanel>}
        {event.championRush && <ChampionRush event={event}/>}
        {event.series.some(m => selected(m.stageId)) && <CompetitionSeriesList event={event} series={event.series.filter(m => selected(m.stageId)).slice(-8)}
          onInspect={inspect} onInspectMatch={inspectEntity && reportMatch} hideScores={spoilers === 'on'}/>}
        <CompetitionEventScoring stages={event.stages}/>
        {trailers && trailers.length > 0 && <EventTrailers event={{ name:event.name, trailers }}/>}
        {!preview && overviewContent}
        <CompetitionSources event={event} checkedAt={checkedAt}/>
      </div>}
      {matchdayTab ? <CompetitionReplayFeed event={event} pathname={pathname} initialMatchId={initialMatchId} viewerLocation={viewerLocation}
        display={display} ongoingNow={pastEvent ? undefined : now ?? Date.parse(checkedAt)}/> : matches}
      {tab === 'teams' && <div className={sectionLayout}><EventOverviewPanel title="Teams & rosters" detail={`${event.teams.length} registered teams`}>
        {event.teams.length > 0 ? <div className={eventLayout.rosterCards}>{event.teams.map(t => <section key={t.id} className={eventLayout.rosterCard} aria-label={t.name}>
          <header><CompetitionTeamName event={event} id={t.id} onInspect={inspect}/>{t.code && <span>{t.code}</span>}</header>
          {t.qualification && <p className={eventLayout.rosterSeed}>{t.qualification}</p>}
          <EventRoster players={competitionRoster(t)} onInspect={inspectEntity && (player => inspectEntity({
            kind:"player",id:player.id,teamId:t.id,label:player.name,stageId:stage,
          }))}/>
        </section>)}</div> : <EsportsEmptyState title="Teams pending" description="Participants have not been confirmed." icon={<UsersThreeIcon size={24}/>}/>}
      </EventOverviewPanel></div>}
      {tab === 'prizes' && <div className={sectionLayout}>
        <EventOverviewPanel title="Prize pool" action={quote && <PrizeCurrencyToggle compactCurrency={quote.currency}
          note={`ECB reference · ${formatEsportsDate(quote.date)}`}/>}>
          {event.prizePool || event.prizeBreakdown?.team || event.prizeBreakdown?.individual
            ? <dl className={eventLayout.prizeCards} aria-live="polite">
              {event.prizePool && <div data-total><dt><TrophyIcon size={19} weight="duotone" aria-hidden="true"/>Total prize pool</dt><dd>{prizeLabel(event.prizePool)}</dd></div>}
              {event.prizeBreakdown?.team && <div><dt><UsersThreeIcon size={19} aria-hidden="true"/>Team prizes</dt><dd>{prizeLabel(event.prizeBreakdown.team)}</dd></div>}
              {event.prizeBreakdown?.individual && <div><dt><MedalIcon size={19} aria-hidden="true"/>Individual awards</dt><dd>{prizeLabel(event.prizeBreakdown.individual)}</dd></div>}
            </dl> : <EsportsEmptyState title="Prize pool pending" description="Prize totals have not been published." icon={<TrophyIcon size={24}/>}/>}
        </EventOverviewPanel>
        <EventOverviewPanel title="Prize distribution">
          {payoutStages.length ? <div className={eventLayout.payoutStages}>
            {payoutStages.map(({id,name,payouts}, index) => {
              const hasTeams = payouts.some(row => row.teamId);
              return <details className={eventLayout.payoutStage} key={id ?? 'overall'} open={index === 0 || id === event.stages.at(-1)?.id}>
                <summary><strong>{name}</strong><span aria-live="polite">Listed payouts · {payoutLabel(payouts.reduce((sum, row) => sum + row.amount, 0))}</span><CaretDownIcon size={17} aria-hidden="true"/></summary>
                <CompetitionTable caption={`${name} prize distribution`} columns={hasTeams ? ['Place', 'Team', 'Prize'] : ['Place', 'Prize']}
                  rows={payouts.toSorted((a,b) => a.place-b.place).map(row => [
                    `#${row.place}`,
                    ...(hasTeams ? [row.teamId ? <CompetitionTeamName key={row.teamId} event={event} id={row.teamId} onInspect={inspectStanding(id ?? "")}/> : '—'] : []),
                    payoutLabel(row.amount),
                  ])}/>
              </details>;
            })}
          </div> : <EsportsEmptyState title="Payouts pending" description="Placement prizes have not been published." icon={<CoinsIcon size={24}/>}/>}
        </EventOverviewPanel>
        {awardCategories.length > 0 && <EventOverviewPanel title="Announced awards">
          <ul className={eventLayout.announcedAwards}>{awardCategories.map(title => <li key={title}>{title}</li>)}</ul>
        </EventOverviewPanel>}
      </div>}
      {tab === 'awards' && <div id="event-awards-content" className={sectionLayout}>
      {awardRows.length > 0 ? <EventAwards showFlags={showFlags} onInspectTeam={inspectEntity && inspect}
        formatCash={awardCash} convertibleCurrency={quote?.currency === awardCurrency ? awardCurrency : null}
        renderRecipient={row => {
          const award = awardsById.get(row.id);
          return award ? awardRecipient(award) : null;
        }}
        event={{awards:awardRows,checkpoint:{teams:awardTeams},awardPrizePoolInr:0,prizeCurrency:archiveCurrency}}/>
        : (awardCategories.length > 0 || !top.length) && <EventOverviewPanel title="MVPs & awards">
          {awardCategories.length > 0 && <ul className={eventLayout.announcedAwards}>
            {awardCategories.map(title => <li key={title}>{title}</li>)}
          </ul>}
          <EsportsEmptyState title="Awards pending" description="Winners have not been confirmed." icon={<MedalIcon size={24}/>}/>
        </EventOverviewPanel>}
      {top.length > 0 && <EventOverviewPanel title="Top eliminators" detail={stageName(top[0].stageId)}>
        <ol className={`${archive.topPlayers} ${eventLayout.eliminators}`}>{top.map((row, index) => <li key={row.id}>
          <span>{String(index + 1).padStart(2,"0")}</span>
          <div><strong>{playerName(row.teamId,row.playerId,row.stageId)}</strong>
            <CompetitionTeamName event={event} id={row.teamId} onInspect={inspectStanding(row.stageId)}/></div>
          <strong>{row.metrics.eliminations}<small>eliminations</small></strong>
        </li>)}</ol>
      </EventOverviewPanel>}
      </div>}
      {tab === 'progression' && <div className={sectionLayout}>
        <CompetitionProgression event={event} stageId={stage} pathname={pathname} onStageChange={changeStage}
          onInspect={inspect} onInspectStage={inspectEntity && inspectStage} onInspectMatch={inspectEntity && reportMatch}/>
      </div>}
      {tab === 'statistics' && <CompetitionPlayerStats key={event.id} event={event} sectionLayout={sectionLayout} onInspect={inspect} onInspectReport={inspectEntity}/>}
      {tab === 'news' && <EventNews entries={news}/>}
      </>}
      {report && <CompetitionReportDialog event={event} hideScores={spoilers === 'on'}
        initial={report} matchesPath={`${pathname}?tab=matches`} onClose={() => setReport(undefined)}
        shareTeamTarget={(team,stage) => `${pathname}?${new URLSearchParams({tab:'overview',stage,team})}`}/>}
      <dialog ref={dialog} className={live.teamPanel} aria-labelledby="competition-team-title" onPointerDown={dismissTeamDialogOnBackdrop} onClose={() => setSelectedTeam(null)}><header className={live.teamPanelHeader}><h2 id="competition-team-title">{roster?.name ?? 'Team details'}</h2><button type="button" className={live.teamPanelClose} aria-label="Close team details" onClick={() => dialog.current?.close()}><XIcon size={22} aria-hidden="true"/></button></header>{roster && <div className={live.teamPanelBody}><div className={live.teamPanelEvent}><strong>{event.name}</strong><span>Registered roster</span></div><EventRoster players={competitionRoster(roster)}/></div>}</dialog>
    </div>
  </>;
}
