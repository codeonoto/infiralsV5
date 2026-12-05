"use client";

import { EsportsEmptyState } from "./esports-empty-state";

import { useEffect, useState } from "react";
import { ArrowUpRightIcon, PlayIcon, XIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import type { FeedResult } from "@/lib/esports/competition-live-view";
import { competitionScorecard, competitionScorecardHref, type CompetitionScorecard } from "@/lib/esports/competition-scorecard";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { matchMapArtwork } from "@/lib/esports/match-map-artwork";
import { matchCardTitle, MatchMapOverlay, MatchWinnerBadge } from "./competition-match-card-parts";
import { CompetitionTable, CompetitionTeamName, competitionValue } from "./competition-presentation";
import { EsportsContentSkeleton } from "./esports-content-skeleton";
import { EventLogo } from "./event-logo";
import { EsportsShareLink } from "./esports-share-link";
import { EsportsReportTrigger } from "./esports-report-trigger";
import actions from "./esports-report-actions.module.css";
import s from "./competition-match-sheet.module.css";

type MatchEvent = Pick<Competition, "id" | "name" | "game" | "teams" | "showTeamFlags" | "media">
  & { stages: Pick<Competition["stages"][number], "id" | "name">[] };

export function CompetitionMatchSheet({ event, match, stageId, matchesPath, initialScorecard, title, onClose, onInspectTeam, onInspectStage }: {
  event: Competition | MatchEvent; match: FeedResult; stageId: string; matchesPath: string; initialScorecard?: CompetitionScorecard;
  title: string; onClose: () => void;
  onInspectTeam: (teamId: string, stageId: string) => void;
  onInspectStage?: (stageId: string, name: string) => void;
}) {
  const [remote, setRemote] = useState<CompetitionScorecard | "missing" | "error">();
  const [attempt, setAttempt] = useState(0);
  const local = initialScorecard ?? ("brMatches" in event ? competitionScorecard(event, match.id) : undefined);
  const needsLookup = !local;
  const { id: eventId, game } = event;
  const { id: matchId } = match;
  const scorecard = local ?? (typeof remote === "object" ? remote : undefined);
  const date = scorecard?.date ?? match.playedOn;
  const stage = event.stages.find(stage => stage.id === (scorecard?.stageId ?? stageId));
  const day = scorecard?.dayNumber ?? match.dayNumber;
  const { number, title: mapName } = matchCardTitle(match.label);
  const art = matchMapArtwork(game, scorecard?.map ?? mapName);
  const leader = match.teamId ? scorecard?.rows.find(row => row.teamId === match.teamId) : undefined;
  const won = match.detail === "Match winner";
  const sharePath = competitionScorecardHref(matchesPath, matchId, scorecard?.stageId ?? stageId, date);
  const inspectTeam = (id: string) => onInspectTeam(id,scorecard?.stageId ?? stageId);

  useEffect(() => {
    if (!needsLookup) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ game, event: eventId, match: matchId });
    fetch(`/api/esports/scorecard?${params}`, { signal: controller.signal }).then(async response => {
      const result = response.status === 404 ? "missing" : response.ok ? await response.json() : "error";
      if (!controller.signal.aborted) setRemote(result);
    }).catch(() => { if (!controller.signal.aborted) setRemote("error"); });
    return () => controller.abort();
  }, [attempt, eventId, game, matchId, needsLookup]);

  return <>
    <header className={s.heading}>
      {art && <MatchMapOverlay art={art} className={s.headingArt}/>}
      <div className={s.title}>
        <div className={s.reportEvent}>{event.media?.logoSrc && <EventLogo src={event.media.logoSrc} variants={event.media.logoVariants} width={27} height={27}/>}<span>{event.name}</span></div>
        <div className={s.matchIdentity}>
          {number && <span className={s.matchNumber} aria-hidden="true">{number.padStart(2,"0")}</span>}
          <h2 id={title} tabIndex={-1}>{number && <span className={s.srOnly}>Match {number} · </span>}{mapName}</h2>
        </div>
        <dl className={s.reportContext}>
          {stage && <div><dt>Stage</dt><dd>{onInspectStage ? <EsportsReportTrigger onClick={() => onInspectStage(stage.id,stage.name)}>{stage.name}</EsportsReportTrigger> : stage.name}</dd></div>}
          {day != null && <div><dt>Match day</dt><dd>Day {day}</dd></div>}
          {scorecard?.group && <div><dt>Group</dt><dd>{scorecard.group}</dd></div>}
          {date && <div><dt>Date</dt><dd><time dateTime={date}>{formatEsportsDate(date)}</time></dd></div>}
        </dl>
      </div>
      <button type="button" className={s.close} aria-label="Close scorecard" onClick={onClose}>
        <XIcon size={20} aria-hidden="true"/>
      </button>
    </header>
    <div className={s.body}>
      {match.teamId && <section className={s.highlight} data-winner={won || undefined} aria-label={won ? "Match winner" : "Scoreboard leader"}>
        <div className={s.team}>
          {won ? <MatchWinnerBadge booyah={game === "ffmax"} className={s.winnerBadge}/> : <span className={s.badge}>Scoreboard leader</span>}
          <CompetitionTeamName event={event} id={match.teamId} onInspect={inspectTeam}/>
        </div>
        <dl className={s.metrics}>
          <div><dt>Finish points</dt><dd>{competitionValue(leader?.finishPoints ?? match.finishPoints)}</dd></div>
          <div><dt>Match points</dt><dd>{competitionValue(leader?.total ?? match.points)}</dd></div>
        </dl>
      </section>}
      {scorecard ? scorecard.rows.length ? <>
        <div className={s.results}>
          <div className={s.resultsHeading}><h3>Match results</h3><p><span>{scorecard.rows.length} {scorecard.rows.length === 1 ? "team" : "teams"}</span>
            {scorecard.order === "score" && <span>Ranked by points</span>}</p></div>
          <CompetitionTable caption="Match scorecard" columns={[scorecard.order === "placement" ? "Place" : "Rank", "Team", "Finish points", "Match points"]}
            rows={scorecard.rows.map(row => {
              const winner = won && row.teamId === match.teamId;
              return [row.rank, <span key={row.teamId} className={s.resultTeam} data-winner={winner || undefined}>
                <CompetitionTeamName event={event} id={row.teamId} onInspect={inspectTeam}/>
                {winner && <MatchWinnerBadge booyah={game === "ffmax"} className={s.winnerBadge}/>}
              </span>, competitionValue(row.finishPoints), competitionValue(row.total)];
            })}/>
        </div>
      </> : <EsportsEmptyState title="Results pending" description="Team results have not been published for this match."/>
        : remote === "missing" ? <EsportsEmptyState title="Scorecard unavailable"/>
        : remote === "error" ? <div className={s.note}>Could not load the scorecard. <button type="button" onClick={() => {
          setRemote(undefined);
          setAttempt(previous => previous + 1);
        }}>Try again</button></div>
        : <EsportsContentSkeleton label="Loading scorecard" variant="table"/>}
    </div>
    <footer className={s.actions}>
      {scorecard?.replay && <a className={`${actions.action} ${s.replay}`} href={scorecard.replay.url} target="_blank" rel="noopener noreferrer">
        <PlayIcon size={14} weight="fill" aria-hidden="true"/>{scorecard.replay.match ? "Watch this match" : "Watch day replay"}<ArrowUpRightIcon size={14} aria-hidden="true"/>
      </a>}
      {scorecard && matchesPath && <EsportsShareLink href={sharePath} label="Copy match link"/>}
    </footer>
  </>;
}
