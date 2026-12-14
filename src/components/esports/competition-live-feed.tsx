"use client";

import { EsportsEmptyState } from "./esports-empty-state";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, CalendarBlankIcon, CaretDownIcon, MapPinIcon, TrophyIcon } from "@phosphor-icons/react";
import type { PublishedCompetition } from "@/lib/esports/competition";
import { competitionEventHref } from "@/lib/esports/competition-listing";
import { competitionLiveDays, competitionLiveView } from "@/lib/esports/competition-live-view";
import { esportsIsoDay, formatEsportsDate, formatEsportsTime } from "@/lib/esports/date-time";
import { CompetitionBroadcast, CompetitionSeriesCard, CompetitionStandings, CompetitionTeamName, competitionStamp, competitionValue } from "./competition-presentation";
import { EventLogo } from "./event-logo";
import { EsportsSelect } from "./esports-select";
import { CompetitionMatchday } from "./battle-royale-live-feed";
import { useEsportsPointsAnchor } from "./use-esports-points-anchor";
import live from "./bgmi-live-feed.module.css";
import styles from "./competition-viewer-controls.module.css";
import battleRoyale from "./battle-royale-live-feed.module.css";
import { esportsLiveViewHref, type EsportsViewerLocation } from "@/lib/esports/viewer-location";
import { EsportsShareLink } from "./esports-share-link";
import { useEsportsPreference } from "./use-esports-preference";
import { CompetitionReportDialog, type CompetitionReport } from "./competition-report-dialog";
import { EsportsReportTrigger } from "./esports-report-trigger";
import actions from "./esports-report-actions.module.css";

function matchTime(startsAt: string | null, today: string | undefined) {
  if (!startsAt) return "Time to be confirmed";
  return esportsIsoDay(startsAt) === today ? formatEsportsTime(startsAt) : competitionStamp(startsAt);
}

export function CompetitionLiveFeed({ record, now, initialTarget }: { record: PublishedCompetition; now: number; initialTarget?: EsportsViewerLocation }) {
  const [view, setView] = useState<"schedule" | "results">("schedule");
  const [selectedStage, setSelectedStage] = useState<string | null>(initialTarget?.stage ?? null);
  const [selectedDay, setSelectedDay] = useState<{ stageId: string; date: string } | undefined>(
    initialTarget?.stage && initialTarget.day ? { stageId: initialTarget.stage, date: initialTarget.day } : undefined);
  const [initialTeam, setInitialTeam] = useState(initialTarget?.team);
  const [standingsOpen, setStandingsOpen] = useState(false);
  const [report,setReport] = useState<CompetitionReport>();
  const [spoilers, setSpoilers] = useEsportsPreference("hide-series-spoilers");
  const hideScores = spoilers === "on";
  const standingsId = useId();
  const event = record.published;
  const today = now > 0 && Number.isFinite(now) ? esportsIsoDay(now) : undefined;
  const currentStage = event.lifecycle?.stageId;
  const scheduledStage = today ? event.broadcasts?.find(row => row.stageId && row.airedOn === today)?.stageId : null;
  const defaultStage = event.lifecycle?.matchLive ? currentStage : scheduledStage ?? currentStage;
  const stageId = event.stages.find(stage => stage.id === selectedStage)?.id ?? defaultStage;
  const isCurrentStage = stageId === currentStage;
  const completedEvent = event.lifecycle?.phase === "completed" || event.status === "completed";
  const actualLive = !completedEvent && isCurrentStage && Boolean(event.lifecycle?.matchLive);
  const matchState = !completedEvent && isCurrentStage ? event.lifecycle?.matchState : undefined;
  const status = completedEvent ? "Completed" : matchState === "break" ? "On break" : matchState === "result-pending" ? "Result pending" : "Ongoing";
  const activeId = isCurrentStage ? event.lifecycle?.activeMatchId : undefined;
  const matchday = competitionLiveView(event, stageId, activeId, now);
  const { active, upcoming, undated, pending, results, boards, leaders, nextStage } = matchday;
  const isBattleRoyale = event.format === "battle-royale";
  const days = isBattleRoyale ? competitionLiveDays(event, stageId, results) : [];
  const day = selectedDay && selectedDay.stageId === stageId ? days.find(day => day.date === selectedDay.date) : undefined;
  const { points, rememberPointsPosition } = useEsportsPointsAnchor(stageId, day?.date);
  const stageName = event.stages.find(stage => stage.id === stageId)?.name;
  const canChooseStage = event.stages.length > 1;
  const location = [canChooseStage ? null : stageName, event.venue].filter(Boolean).join(" · ");
  const next = upcoming[0] ?? undated[0];
  const hasSchedule = Boolean(upcoming.length || undated.length || pending.length);
  const currentView = hasSchedule && results.length ? view : hasSchedule ? "schedule" : "results";
  const eventPath = competitionEventHref(record);
  const matchesPath = `${eventPath}?${new URLSearchParams({ tab:"matches", ...(stageId && {stage:stageId}), ...(day && {day:day.date}) })}`;
  const boardLabel = boards[0]?.scorecardsOnly ? "Scorecard totals" : "Stage standings";
  const inspectTeam = (teamId: string) => setReport({teamId,stageId:stageId ?? "",label:event.teams.find(team => team.id === teamId)?.name});
  const inspectMatch = (id:string,label:string,matchStage = stageId ?? "") => setReport({entity:{kind:"match",id,label,stageId:matchStage}});

  function changeStage(id: string, fromPoints = false) {
    if (id === stageId) return;
    if (fromPoints) rememberPointsPosition();
    setSelectedStage(id);
    setSelectedDay(undefined);
    setView("schedule");
    setStandingsOpen(false);
    setInitialTeam(undefined);
  }

  function changeDay(date:string, fromPoints = false) {
    if (!stageId || date === (day?.date ?? "")) return;
    if (fromPoints) rememberPointsPosition();
    setSelectedDay(date ? {stageId,date} : undefined);
  }

  const scopeFilters = (fromPoints = false) => <>
    {canChooseStage && <EsportsSelect label="Stage" value={stageId ?? ""} menuAppearance="profile"
      options={event.stages.map(stage => ({ value:stage.id,label:stage.name }))} onValueChange={value => changeStage(value,fromPoints)}/>}
    {stageId && days.length > 0 && <EsportsSelect label="Day" value={day?.date ?? ""} menuAppearance="profile"
      options={[{ value:"",label:"All days" }, ...days.map(day => ({ value:day.date,label:`Day ${day.number}` }))]}
      onValueChange={date => changeDay(date,fromPoints)}/>}
  </>;

  return <section className={`${live.page} ${styles.livePage} ${isBattleRoyale ? battleRoyale.feed : styles.seriesPage}`}
    aria-label={`${event.name} event feed`} data-competition-feed={event.id} data-battle-royale-feed={isBattleRoyale || undefined}>
    <header className={styles.liveHeader}>
      <div className={styles.liveIdentity}>
        {event.media?.logoSrc && <EventLogo src={event.media.logoSrc} variants={event.media.logoVariants} width={56} height={56}/>}
        <div className={styles.liveTitle}>
          <span className={styles.liveStatus} data-live={actualLive || undefined}>{actualLive ? "Live now" : status}</span>
          <h1>{event.name}</h1>
          {location && <p className={styles.liveVenue}><MapPinIcon size={15} weight="bold" aria-hidden="true"/>{location}</p>}
        </div>
      </div>
      <div className={styles.liveActions} role="group" aria-label="Live Feed controls">
        {scopeFilters()}
        <Link className={actions.action} href={eventPath}>Event details<ArrowUpRightIcon size={15} aria-hidden="true"/></Link>
        <EsportsShareLink label="Share view" href={esportsLiveViewHref(event.game, { event:event.id, stage:stageId ?? undefined, day:day?.date })}/>
        {!isBattleRoyale && <button type="button" className={actions.action} aria-pressed={hideScores}
          onClick={() => setSpoilers(hideScores ? "" : "on")}>Hide series scores</button>}
      </div>
    </header>
    {isBattleRoyale ? <CompetitionMatchday event={event} matchday={matchday} pointsRef={points}
      stageId={stageId} stageName={stageName} day={day} matchesPath={matchesPath} today={today} now={now}
      activeId={activeId} activeState={matchState} actualLive={actualLive} onStageChange={id => changeStage(id,true)} scopeFilters={scopeFilters(true)}
      initialTeam={initialTeam && event.teams.some(team => team.id === initialTeam) ? initialTeam : undefined}/> : <>
    <div className={battleRoyale.divider} aria-hidden="true"/>
    <div className={styles.feedGrid}>
      <CompetitionBroadcast key={stageId} event={event} stageId={stageId} matchId={activeId} airedOn={today} asOf={now} deferVideo/>
      <div className={styles.feedColumnDivider} aria-hidden="true"/>
      <aside className={styles.feedRail} aria-label="Match center">
        <header><h2>Match center</h2></header>
        {active && (actualLive || matchState === "break" || matchState === "result-pending") ? <section className={styles.featureMatch}>
          {active.series ? <CompetitionSeriesCard event={event} series={active.series} label={actualLive ? "Live" : status}
            hideScores={hideScores} onInspect={inspectTeam} onInspectMatch={inspectMatch}/> : <>
            <span className={styles.featureLabel}>{actualLive ? "On air" : status}</span><strong><EsportsReportTrigger
              onClick={() => inspectMatch(active.id,active.label)}>{active.label}</EsportsReportTrigger></strong>
          </>}
        </section> : next ? <section className={styles.featureMatch}>
          {next.series ? <CompetitionSeriesCard event={event} series={next.series} label="Next match"
            onInspect={inspectTeam} onInspectMatch={inspectMatch} hideScores={hideScores}/> : <>
            <span className={styles.featureLabel}><CalendarBlankIcon size={16} aria-hidden="true"/>{next.startsAt ? "Next match" : "Scheduled"}</span>
            <strong><EsportsReportTrigger onClick={() => inspectMatch(next.id,next.label)}>{next.label}</EsportsReportTrigger></strong>
            {next.startsAt ? <time dateTime={next.startsAt}>{matchTime(next.startsAt, today)}</time> : <span>{matchTime(null, today)}</span>}
          </>}
        </section> : nextStage ? <section className={styles.featureMatch}>
          <span className={styles.featureLabel}><CalendarBlankIcon size={16} aria-hidden="true"/>Next stage</span>
          <button type="button" aria-haspopup="dialog" onClick={() => setReport({entity:{kind:"stage",id:nextStage.id,label:nextStage.name}})}>
            {nextStage.name}<ArrowRightIcon size={16} aria-hidden="true"/></button>
        </section> : <EsportsEmptyState title={completedEvent ? "Tournament completed" : pending.length ? "Result pending" : "No upcoming matches"}
          description={completedEvent ? "Final results and standings are available below." : pending.length ? undefined : "No matches are scheduled for this stage."}/>}
        {results[0]?.series && <section className={styles.feedLatest}>
          <h3><TrophyIcon size={16} aria-hidden="true"/>Latest result</h3>
          <CompetitionSeriesCard event={event} series={results[0].series} hideScores={hideScores} onInspect={inspectTeam} onInspectMatch={inspectMatch}/>
        </section>}
        {boards.length > 0 && <section className={styles.feedLeaders}>
          <div className={styles.leadersHeading}>
            <h3>{boards[0]?.lobby ?? boardLabel}</h3>
            <button type="button" onClick={() => setStandingsOpen(open => !open)} aria-controls={standingsId}
              aria-expanded={standingsOpen}>{standingsOpen ? "Hide table" : "Full table"}<CaretDownIcon size={15} aria-hidden="true"/></button>
          </div>
          {boards.length === 1 && boards[0].throughMatch != null &&
            <p>Through {boards[0].throughMatch} {boards[0].throughMatch === 1 ? "match" : "matches"}</p>}
          {leaders.length > 0 && <ol aria-label={boardLabel}>
            {leaders.map(team => <li key={team.teamId}>
              <span>{team.rank}</span><CompetitionTeamName event={event} id={team.teamId} onInspect={inspectTeam}/>
              <strong>{competitionValue(team.points)} <small>pts</small></strong>
            </li>)}
          </ol>}
          {boards.length > 1 && <p>{boards.length} standings tables available</p>}
        </section>}
      </aside>
    </div>
    <div id={standingsId} className={styles.expandedStandings} hidden={!standingsOpen || !boards.length}>
      {standingsOpen && boards.map(board => <CompetitionStandings key={`${board.stageId}:${board.lobby ?? ""}`} event={event} board={board}
        onInspect={inspectTeam} onInspectStage={(id,label) => setReport({entity:{kind:"stage",id,label}})}/>)}
    </div>
    {(hasSchedule || results.length > 0) && <section className={styles.feedTimeline} aria-label="Stage matches">
      <header><h2>{stageName && stageId ? <EsportsReportTrigger onClick={() => setReport({entity:{kind:"stage",id:stageId,label:stageName}})}>
        {stageName} matches</EsportsReportTrigger> : "Stage matches"}</h2>
        <Link className={styles.watchLink} href={matchesPath}>Matches &amp; streams<ArrowUpRightIcon size={15} aria-hidden="true"/></Link>
      </header>
      {hasSchedule && results.length > 0 && <div className={styles.feedTabs} role="group" aria-label="Match updates view">
        <button type="button" aria-pressed={currentView === "schedule"} onClick={() => setView("schedule")}>Schedule</button>
        <button type="button" aria-pressed={currentView === "results"} onClick={() => setView("results")}>Recent results</button>
      </div>}
      {currentView === "schedule" ? <ul className={styles.timelineGrid} aria-label="Match schedule">
        {[...upcoming, ...undated, ...pending].slice(0, 8).map(match => <li key={match.id} data-series={Boolean(match.series) || undefined}>
          {match.series ? <CompetitionSeriesCard event={event} series={match.series} label={pending.includes(match) ? "Result pending" : undefined}
            hideScores={hideScores} onInspect={inspectTeam} onInspectMatch={inspectMatch}/> : <>
          <span className={styles.matchNote}>{pending.includes(match) ? "Result pending" : match.startsAt ? "Scheduled" : "Time to be confirmed"}</span>
          <strong className={styles.resultTitle}><EsportsReportTrigger onClick={() => inspectMatch(match.id,match.label)}>{match.label}</EsportsReportTrigger></strong>
          {match.startsAt && <time dateTime={match.startsAt}>{matchTime(match.startsAt, today)}</time>}
          </>}
        </li>)}
      </ul> : <ul className={styles.timelineGrid} aria-label="Recent match results">
        {results.slice(0, 8).map(result => <li key={result.id} data-series={Boolean(result.series) || undefined}>
          {result.series ? <CompetitionSeriesCard event={event} series={result.series} hideScores={hideScores}
            onInspect={inspectTeam} onInspectMatch={inspectMatch}/> : <>
            <strong className={styles.resultTitle}><EsportsReportTrigger onClick={() => inspectMatch(result.id,result.label)}>{result.label}</EsportsReportTrigger></strong>
            {result.date && <time dateTime={result.date}>{formatEsportsDate(result.date)}</time>}
          </>}
        </li>)}
      </ul>}
    </section>}
    {report && <CompetitionReportDialog event={event} initial={report} matchesPath={matchesPath}
      hideScores={hideScores} onClose={() => setReport(undefined)}/>}
    </>}
  </section>;
}
