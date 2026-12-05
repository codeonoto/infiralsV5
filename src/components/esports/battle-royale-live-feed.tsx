"use client";

import { useMemo, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ArrowDownIcon, ArrowRightIcon, CalendarBlankIcon, FlagCheckeredIcon, TrophyIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import type { CompetitionFeedDay, competitionLiveView, FeedResult } from "@/lib/esports/competition-live-view";
import { competitionDayBoards } from "@/lib/esports/competition-standings";
import type { GameDisplaySettings } from "@/lib/esports/game-display";
import { esportsIsoDay, formatEsportsDate } from "@/lib/esports/date-time";
import { CompetitionBroadcast, CompetitionSeriesCard, CompetitionStandings, CompetitionTeamName } from "./competition-presentation";
import { CompetitionRailMatchCard } from "./competition-rail-match-card";
import { CompetitionReportDialog, type CompetitionReport } from "./competition-report-dialog";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EsportsSelect } from "./esports-select";
import { EsportsEditorialLink } from "./esports-editorial-link";
import { EsportsEmptyState } from "./esports-empty-state";
import actions from "./esports-report-actions.module.css";
import { esportsLiveViewHref } from "@/lib/esports/viewer-location";
import live from "./bgmi-live-feed.module.css";
import styles from "./battle-royale-live-feed.module.css";

type Props = {
  event: Competition;
  matchday: Pick<ReturnType<typeof competitionLiveView>, "active" | "boards" | "results">;
  stageId?: string | null;
  stageName?: string;
  day?: CompetitionFeedDay;
  matchesPath: string;
  today?: string;
  now?: number;
  activeId?: string | null;
  activeState?: NonNullable<Competition["lifecycle"]>["matchState"];
  actualLive?: boolean;
  onStageChange: (id: string) => void;
  scopeFilters: ReactNode;
  pointsRef: RefObject<HTMLElement | null>;
  initialTeam?: string;
  replay?: { matchId?: string; hideScores?: boolean; display?: GameDisplaySettings; recordingsOnly?: boolean };
};

const visibleMatchRows = 6;

export function CompetitionMatchday({ event, matchday, stageId, stageName, day, matchesPath, today, now, activeId, activeState, onStageChange, scopeFilters, pointsRef, actualLive, initialTeam, replay }: Props) {
  const [selectedBoard, setSelectedBoard] = useState("");
  const stageForMatch = (match: FeedResult) => match.stageId ?? stageId ?? event.liveMatchResults?.find(item => item.id === match.id)?.stageId ?? "";
  const matchReport = (match: FeedResult): CompetitionReport => match.series || match.detail === "Result pending" || match.detail === "Scheduled" || match.id === activeId
    ? { entity:{kind:"match", id:match.id, label:match.label, stageId:stageForMatch(match)} }
    : { match, stageId:stageForMatch(match) };
  const [report, setReport] = useState<CompetitionReport | undefined>(() => {
    const linkedMatch = replay?.matchId && matchday.results.find(match => match.id === replay.matchId);
    if (replay?.matchId && matchday.active?.id === replay.matchId) {
      const active = matchday.active;
      return {entity:{kind:"match",id:active.id,label:active.label,stageId:active.stageId}};
    }
    return linkedMatch ? matchReport(linkedMatch) : initialTeam ? {teamId:initialTeam,stageId:stageId ?? ""} : undefined;
  });
  const [stageTotalDate, setStageTotalDate] = useState("");
  const { active, boards } = matchday;
  const results = day ? matchday.results.filter(result => result.playedOn === day.date) : matchday.results;
  const activeDay = active?.startsAt ? esportsIsoDay(active.startsAt) : today;
  const activeOnDay = !day || day.date === activeDay;
  const activeLabel = actualLive ? "Live" : activeState === "break" ? "On break" : activeState === "result-pending" ? "Result pending" : undefined;
  const matches: FeedResult[] = active && activeLabel && activeOnDay
    ? [{ id: active.id, stageId:active.stageId, label: active.label, date: active.startsAt, detail: activeLabel, series:active.series }, ...results]
    : results;
  const series = event.format !== "battle-royale";
  const matchRows = Math.min(matches.length, series ? 4 : visibleMatchRows);
  const date = day?.date;
  const isReplay = Boolean(replay);
  const dayBoards = useMemo(() => {
    if (!date || !stageId) return [];
    const snapshots = isReplay ? competitionDayBoards(event, stageId, date)
      : event.standings.filter(board => board.stageId === stageId && board.recordedOn === date);
    return [...new Map(snapshots.filter(board => board.rows.length).map(board => [board.lobby ?? "", board])).values()];
  }, [event, stageId, date, isReplay]);
  const dayKey = `${stageId ?? ""}:${day?.date ?? ""}`;
  const showDayBoard = Boolean(day && dayBoards.length && stageTotalDate !== dayKey);
  const visibleBoards = showDayBoard ? dayBoards : boards;
  const boardOptions = visibleBoards.map(board => ({
    value: JSON.stringify([board.stageId, board.lobby ?? null, showDayBoard ? board.recordedOn : null]),
    label: board.lobby ?? (board.scorecardsOnly ? "Scorecard totals" : "Overall"),
  }));
  const boardIndex = Math.max(0, boardOptions.findIndex(option => option.value === selectedBoard));
  const board = visibleBoards.at(boardIndex);
  const alternateBoard = board ? undefined : event.standings.findLast(item => item.stageId !== stageId && item.rows.length > 0);
  const alternateStage = alternateBoard ? event.stages.find(stage => stage.id === alternateBoard.stageId) : undefined;
  const tableControls = <>
    {scopeFilters}
    {visibleBoards.length > 1 && <EsportsSelect label="Table" value={boardOptions[boardIndex]?.value ?? ""} menuAppearance="profile"
      options={boardOptions} onValueChange={setSelectedBoard}/>}
    {day && dayBoards.length > 0 && boards.length > 0 && <EsportsSelect label="Totals" value={showDayBoard ? "day" : "stage"} menuAppearance="profile"
      options={[{value:"day",label:`After Day ${day.number}`},{value:"stage",label:"Stage total"}]}
      onValueChange={value => setStageTotalDate(value === "stage" ? dayKey : "")}/>}
  </>;

  return <>
    <div className={styles.divider} aria-hidden="true"/>
    <div className={`${live.watchGrid} ${styles.watchRow}`}>
      <CompetitionBroadcast key={dayKey} event={event} stageId={stageId} matchId={activeOnDay ? activeId : undefined}
        airedOn={day?.date ?? today} exactDay={day?.date} asOf={now} deferVideo matchday
        replayOnly={Boolean(replay) && replay?.recordingsOnly !== false} deferRecording={Boolean(replay)}
        matchdayStatus={activeOnDay ? actualLive ? "Live now" : activeLabel : undefined}/>
      <div className={`${styles.divider} ${styles.watchDivider}`} aria-hidden="true"/>
      <section id={replay ? "match-scorecard" : undefined} className={`${live.scheduleColumn} ${styles.matches}`} data-series={series || undefined} aria-label="Matches">
        <header className={live.scheduleHeader}>
          <div><h2>Matches</h2>{(day || stageName) && <p className={styles.feedTag}><CalendarBlankIcon size={14} aria-hidden="true"/>
            {day ? <>Day {day.number} <time dateTime={day.date}>{formatEsportsDate(day.date)}</time></>
              : stageName && stageId ? <EsportsReportTrigger onClick={() => setReport({entity:{kind:"stage",id:stageId,label:stageName}})}>{stageName}</EsportsReportTrigger> : stageName}</p>}</div>
          {results.length > 0 && <span className={`${live.completion} ${styles.resultCount}`}><strong>{results.length}</strong>
            <span>{replay ? results.length === 1 ? "match" : "matches" : results.length === 1 ? "result" : "results"}</span></span>}
        </header>
        <div className={styles.matchesBody}>
          {matches.length > 0 ? <ul key={dayKey} className={styles.matchList} style={{ "--visible-match-rows": matchRows } as CSSProperties}
            tabIndex={matches.length > matchRows ? 0 : undefined}
            aria-label={matches.length > results.length ? "Live match and results" : "Match results"}>
            {matches.map(match => {
              if (match.series) return <li key={match.id} className={styles.seriesMatch} aria-label={match.label}>
                <CompetitionSeriesCard event={event} series={match.series} hideScores={replay?.hideScores} anchor
                  label={match.id === active?.id || match.detail === "Result pending" ? match.detail : undefined}
                  onInspect={teamId => setReport({ teamId, stageId:stageForMatch(match) })}
                  onInspectMatch={() => setReport(matchReport(match))}/>
              </li>;
              return <CompetitionRailMatchCard key={match.id} game={event.game} label={match.label} status={match.detail} date={match.date}
                liveNow={actualLive && match.id === active?.id} winner={Boolean(match.teamId && match.detail === "Match winner")}
                team={match.teamId ? <CompetitionTeamName event={event} id={match.teamId}
                  onInspect={teamId => setReport({teamId,stageId:stageForMatch(match)})}/> : undefined}
                points={match.teamId ? {total:match.points,finish:match.finishPoints} : undefined}
                openLabel={(match.id === active?.id || match.detail === "Result pending" || match.detail === "Scheduled" ? "Open " : "View scorecard for ") + match.label}
                onOpen={() => setReport(matchReport(match))}/>;
            })}
          </ul> : <EsportsEmptyState title={replay ? "No matches yet" : "No results yet"}
            description={day ? "Nothing has been published for this day." : "Nothing has been published for this stage."}
            icon={<FlagCheckeredIcon size={24}/>}/>}
        </div>
        <footer className={`${live.broadcastFooter} ${styles.matchFooter}`}>
          {matches.length > matchRows && <small className={styles.feedTag}><ArrowDownIcon size={13} weight="bold" aria-hidden="true"/>
            Scroll for {matches.length - matchRows} more</small>}
          {!replay && <EsportsEditorialLink href={matchesPath}>All matches</EsportsEditorialLink>}
        </footer>
      </section>
    </div>
    <div className={styles.divider} aria-hidden="true"/>
    <section ref={pointsRef} className={styles.points} aria-label="Points Table">
      <header className={styles.cardHeading}>
        <div><h2>Points Table</h2>{stageName && stageId && <p className={styles.feedTag}>
          <EsportsReportTrigger onClick={() => setReport({entity:{kind:"stage",id:stageId,label:stageName}})}>{stageName}</EsportsReportTrigger></p>}</div>
        {board && <div className={styles.tableMeta}>
          <span className={styles.feedTag}>{board.scorecardsOnly ? "Scorecard totals" : board.lobby ?? "Stage standings"}</span>
          {board.throughMatch != null && <span className={styles.feedTag}>{board.scorecardsOnly ? `${board.throughMatch} recorded matches` : `After match ${board.throughMatch}`}</span>}
          {showDayBoard && day ? <span className={styles.feedTag}>After Day {day.number} <time dateTime={day.date}>{formatEsportsDate(day.date)}</time></span>
            : day && (!replay || !board.recordedOn) ? <span className={styles.feedTag}>Stage total</span>
              : board.recordedOn && <time className={styles.feedTag} dateTime={board.recordedOn}>{formatEsportsDate(board.recordedOn)}</time>}
        </div>}
      </header>
      {board ? <CompetitionStandings event={event} board={board} daily={showDayBoard} filters={tableControls} display={replay?.display}
        compact layout="live-feed" onInspect={teamId => setReport({teamId,stageId:board.stageId})}/>
        : <><div className={styles.emptyFilters} role="group" aria-label="Points Table controls">{tableControls}</div>
          <EsportsEmptyState title="Standings pending" description="No standings have been published for this stage."
            icon={<TrophyIcon size={24} weight="duotone"/>}
            action={alternateStage && <button type="button" className={actions.action} onClick={() => onStageChange(alternateStage.id)}>
              View {alternateStage.name}<ArrowRightIcon size={15} aria-hidden="true"/>
            </button>}/></>}
    </section>
    {report && <CompetitionReportDialog event={event} initial={report} matchesPath={matchesPath} hideScores={replay?.hideScores} onClose={() => setReport(undefined)}
      shareTeamTarget={(team,stage) => {
        if (!replay) return esportsLiveViewHref(event.game, { event:event.id,stage,team,day:stage === stageId ? day?.date : undefined });
        const params = new URLSearchParams({ tab:"matches",stage,team,...(stage === stageId && day && {day:day.date}) });
        return `${matchesPath.split("?")[0]}?${params}`;
      }}/>}
  </>;
}
