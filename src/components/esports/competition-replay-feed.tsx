"use client";

import { useMemo, useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { competitionLiveDays, competitionLiveView } from "@/lib/esports/competition-live-view";
import { competitionReplayBoards, competitionReplayBroadcasts, competitionReplayMatches } from "@/lib/esports/competition-replay";
import { esportsIsoDay, formatEsportsDate } from "@/lib/esports/date-time";
import type { GameDisplaySettings } from "@/lib/esports/game-display";
import type { EsportsViewerLocation } from "@/lib/esports/viewer-location";
import { CompetitionMatchday } from "./battle-royale-live-feed";
import { EsportsSelect } from "./esports-select";
import { useEsportsPointsAnchor } from "./use-esports-points-anchor";
import { useEsportsPreference } from "./use-esports-preference";
import live from "./bgmi-live-feed.module.css";
import styles from "./battle-royale-live-feed.module.css";

export function CompetitionReplayFeed({ event, pathname, initialMatchId, viewerLocation, display, ongoingNow }: {
  event: Competition; pathname: string; initialMatchId?: string; viewerLocation?: EsportsViewerLocation; display?: GameDisplaySettings;
  ongoingNow?: number;
}) {
  const ongoing = ongoingNow !== undefined;
  const lifecycle = ongoing ? event.lifecycle : undefined;
  const activeId = lifecycle?.matchState === "break" || lifecycle?.matchState === "result-pending" || lifecycle?.matchLive
    ? lifecycle.activeMatchId : undefined;
  const replayEvent = useMemo(() => ongoing ? event : { ...event, broadcasts: competitionReplayBroadcasts(event) }, [event, ongoing]);
  const matches = useMemo(() => competitionReplayMatches(replayEvent, ongoingNow, activeId), [replayEvent, ongoingNow, activeId]);
  const linkedMatch = initialMatchId ? matches.find(match => match.id === initialMatchId) : undefined;
  const initialStage = linkedMatch?.stageId ?? viewerLocation?.stage;
  const [stageSelection, setStage] = useState(initialStage);
  const [daySelection, setDay] = useState(linkedMatch?.playedOn ?? viewerLocation?.day ?? "");
  const [spoilers, setSpoilers] = useEsportsPreference("hide-series-spoilers");
  const stage = event.stages.find(stage => stage.id === stageSelection)
    ?? event.stages.find(stage => stage.id === lifecycle?.stageId)
    ?? event.stages.find(stage => stage.id === matches[0]?.stageId)
    ?? event.stages.find(stage => stage.id === replayEvent.broadcasts?.[0]?.stageId)
    ?? event.stages.at(-1);
  const stageId = stage?.id;
  const isCurrentStage = ongoing && stageId === lifecycle?.stageId;
  const active = useMemo(() => activeId && isCurrentStage
    ? competitionLiveView(event, stageId, activeId, ongoingNow).active : undefined,
    [event, stageId, activeId, isCurrentStage, ongoingNow]);
  const results = useMemo(() => matches.filter(match => !stageId || match.stageId === stageId), [matches, stageId]);
  const days = competitionLiveDays(replayEvent, stageId, results);
  const day = days.find(item => item.date === daySelection);
  const boards = useMemo(() => stageId ? competitionReplayBoards(event, stageId) : [], [event, stageId]);
  const { points, rememberPointsPosition } = useEsportsPointsAnchor(stageId, day?.date);
  const matchesPath = `${pathname}?${new URLSearchParams({ tab:"matches", ...(stageId && {stage:stageId}), ...(day && {day:day.date}) })}`;

  function changeStage(value: string, fromPoints = false) {
    if (value === stageId) return;
    if (fromPoints) rememberPointsPosition();
    setStage(value);
    setDay("");
  }

  function scopeFilters(fromPoints = false) {
    return <>
      {event.stages.length > 1 && <EsportsSelect label="Stage" value={stageId ?? ""} menuAppearance="profile"
        options={event.stages.map(stage => ({value:stage.id,label:stage.name}))} onValueChange={value => changeStage(value, fromPoints)}/>}
      {days.length > 0 && <EsportsSelect label="Day" value={day?.date ?? ""} menuAppearance="profile" options={[{value:"",label:"All days"},
        ...days.toReversed().map(item => ({ value:item.date, label:`Day ${item.number} · ${formatEsportsDate(item.date)}` }))]}
        onValueChange={value => {
          if (fromPoints) rememberPointsPosition();
          setDay(value);
        }}/>}
    </>;
  }

  return <section className={`${live.page} ${styles.feed}`} data-competition-replay aria-label="Matches and streams">
    <div className={styles.replayFilters} role="group" aria-label="Match filters">
      {scopeFilters()}
      {event.format !== "battle-royale" && <button className={styles.replaySpoilers} type="button" aria-pressed={spoilers === "on"}
        onClick={() => setSpoilers(spoilers === "on" ? "" : "on")}>Hide series scores</button>}
    </div>
    <CompetitionMatchday event={replayEvent} matchday={{active,boards,results}} pointsRef={points}
      stageId={stageId} stageName={stage?.name} day={day} matchesPath={matchesPath} scopeFilters={scopeFilters(true)}
      today={ongoingNow === undefined ? undefined : esportsIsoDay(ongoingNow)} now={ongoingNow} activeId={active?.id}
      activeState={isCurrentStage ? lifecycle?.matchState : undefined} actualLive={isCurrentStage && Boolean(lifecycle?.matchLive)}
      onStageChange={value => changeStage(value, true)} initialTeam={event.teams.some(team => team.id === viewerLocation?.team) ? viewerLocation?.team : undefined}
      replay={{ matchId:initialMatchId, hideScores:spoilers === "on", display, recordingsOnly:!ongoing }}/>
  </section>;
}
