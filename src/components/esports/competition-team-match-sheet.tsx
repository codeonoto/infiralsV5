"use client";

import { EsportsEmptyState } from "./esports-empty-state";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowUpRightIcon, ChartBarIcon, FlagCheckeredIcon, GlobeHemisphereWestIcon, IdentificationBadgeIcon, InfoIcon, ListBulletsIcon, TreeStructureIcon, UsersThreeIcon, XIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import type { CompetitionTeamMatch } from "@/lib/esports/competition-scorecard";
import type { CompetitionTeamProfile } from "@/lib/esports/competition-team-profile";
import type { EntityReport } from "./competition-report-dialog";
import { competitionMetricLabel as metricName, competitionPlayerMetricColumns, statMetricOptions } from "@/lib/esports/competition-stat-filters";
import { competitionShowsTeamFlags, teamCountryName } from "@/lib/esports/team-nationality";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { matchMapArtwork } from "@/lib/esports/match-map-artwork";
import { matchCardTitle, MatchMapOverlay, MatchWinnerBadge } from "./competition-match-card-parts";
import { competitionValue } from "./competition-presentation";
import { EventRoster } from "./event-roster";
import { TeamNationalityFlag } from "./team-nationality-flag";
import { EventLogo } from "./event-logo";
import { EsportsContentSkeleton } from "./esports-content-skeleton";
import { EsportsSelect } from "./esports-select";
import { EsportsShareLink } from "./esports-share-link";
import { EsportsReportTrigger } from "./esports-report-trigger";
import s from "./competition-match-sheet.module.css";

const sections = [
  ["matches","Matches",ListBulletsIcon], ["team","Team stats",ChartBarIcon], ["players","Player stats",UsersThreeIcon],
  ["stages","Stages",TreeStructureIcon], ["info","Info",InfoIcon],
] as const;
type Section = typeof sections[number][0];
const TeamReportCharts = lazy(() => import("./competition-report-charts").then(module => ({ default:module.TeamReportCharts })));
const PlayerReportCards = lazy(() => import("./competition-report-charts").then(module => ({ default:module.PlayerReportCards })));

export function CompetitionTeamMatchSheet({ event, teamId, stageId: initialStageId, fallbackName, rosterFirst, title, onClose, shareTarget, onInspectMatch, onInspectEntity }: {
  event: Pick<Competition,"id" | "game" | "name"> & Partial<Pick<Competition,"teams" | "media" | "showTeamFlags">>;
  teamId: string; stageId: string; fallbackName: string; rosterFirst?: boolean; title: string; onClose: () => void;
  shareTarget?: (stage: string) => string;
  onInspectMatch: (match: CompetitionTeamMatch["match"], stageId: string) => void;
  onInspectEntity: (report: EntityReport) => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<CompetitionTeamProfile | "error">();
  const [stageSelection, setStageSelection] = useState("");
  const [result, setResult] = useState<{ stageId: string; attempt: number; rows: CompetitionTeamMatch[] | "error" }>();
  const [attempt, setAttempt] = useState(0);
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [section, setSection] = useState<Section>(rosterFirst ? "info" : "matches");
  const { id, game } = event;
  const data = typeof profile === "object" ? profile : undefined;
  const stageId = stageSelection || data?.stageId || "";
  const stage = data?.stages.find(item => item.id === stageId);
  const knownTeam = event.teams?.find(team => team.id === teamId);
  const teamName = data?.team.name ?? knownTeam?.name ?? fallbackName;
  const teamLogo = data?.team.logo ?? event.media?.teamLogos?.[teamId];
  const teamCountry = data?.team.countryCode ?? knownTeam?.countryCode;
  const flags = data?.showTeamFlags ?? competitionShowsTeamFlags({ ...event, teams:event.teams ?? [] });
  const battleRoyale = data?.format === "battle-royale";
  const rows = data && (!battleRoyale || stageId === data.stageId) ? data.matches : result?.stageId === stageId && result.attempt === attempt ? result.rows : undefined;
  const series = data?.series.filter(row => row.stageId === stageId) ?? [];
  const wins = Array.isArray(rows) ? rows.filter(({ match }) => match.teamId === teamId && match.detail === "Match winner").length : 0;
  const playerColumns = statMetricOptions(stage?.players ?? []);
  const orderedColumns = data ? competitionPlayerMetricColumns(data.format, playerColumns, data.metricOrder?.player, true) : [];

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ game,event:id,team:teamId,view:"profile",...(initialStageId && {stage:initialStageId}) });
    fetch(`/api/esports/scorecard?${params}`,{signal:controller.signal}).then(async response => {
      const value = response.ok ? await response.json() as CompetitionTeamProfile : "error";
      if (!controller.signal.aborted) setProfile(value);
    }).catch(() => { if (!controller.signal.aborted) setProfile("error"); });
    return () => controller.abort();
  }, [game,id,initialStageId,profileAttempt,teamId]);

  const profileStage = data?.stageId;
  useEffect(() => {
    if (!battleRoyale || !stageId || stageId === profileStage || (section !== "matches" && section !== "team")) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ game, event: id, stage: stageId, team: teamId });
    async function load() {
      try {
        const response = await fetch(`/api/esports/scorecard?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Scorecards unavailable");
        const data: CompetitionTeamMatch[] = await response.json();
        if (!controller.signal.aborted) setResult({ stageId, attempt, rows: data });
      } catch {
        if (!controller.signal.aborted) setResult({ stageId, attempt, rows: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, battleRoyale, game, id, profileStage, section, stageId, teamId]);

  function changeStage(value: string) {
    if (value === stageId) return;
    setStageSelection(value);
    body.current?.scrollTo({ top:0 });
  }

  const standing = stage?.standing;
  const statCards = [
    ["Rank",standing?.rank == null ? null : `#${standing.rank}`], ["Points",standing?.points],
    ["Matches played",standing?.played], ["Wins",standing?.wins], ["Eliminations",standing?.eliminations],
    ...Object.entries(stage?.stats ?? {}).filter(([key]) =>
      !(key === "matches" && standing?.played != null || key === "eliminations" && standing?.eliminations != null))
      .map(([key,value]) => [metricName(key),value]),
  ].filter(([,value]) => value != null);

  return <>
      <header className={`${s.heading} ${s.teamHeading}`}>
        <div className={s.title}>
          <p className={s.eventContext}>{event.name}</p>
          <div className={s.teamIdentity}>
            <TeamNationalityFlag countryCode={teamCountry} visible={flags}/>
            <span className={s.identityLogo}>{teamLogo ? <EventLogo src={teamLogo} width={48} height={48}/> : <UsersThreeIcon size={26} aria-hidden="true"/>}</span>
            <h2 id={title} tabIndex={-1}>{teamName}<span className={s.srOnly}> team report</span></h2>
          </div>
        </div>
        <button type="button" className={s.close} aria-label="Close team match results" onClick={onClose}>
          <XIcon size={20} aria-hidden="true"/>
        </button>
        {!!data?.stages.length && <div className={s.stagePicker}>
          <EsportsSelect label="Stage" value={stageId} menuAppearance="profile" options={data.stages.map(item => ({ value: item.id, label: item.name }))}
            onValueChange={changeStage}/>
          {!!stage?.groups.length && <p className={s.teamGroups}>{stage.groups.length === 1 ? "Group" : "Groups"} <strong>{stage.groups.join(" · ")}</strong></p>}
        </div>}
      </header>
      {data && <nav className={s.reportTabs} aria-label="Team report sections">
        {sections.map(([key,label,Icon]) => <button className={s.reportTab} type="button" key={key} aria-pressed={section === key} onClick={() => {
          setSection(key); body.current?.scrollTo({top:0});
        }}><Icon size={15} aria-hidden="true"/><span>{label}</span></button>)}
      </nav>}
      <div className={s.body} ref={body} aria-busy={!profile || Boolean(data && (section === "matches" || section === "team") && stageId && !rows)}>
        {profile === "error" && <p className={s.note}>Could not load the team report. <button type="button" onClick={() => {
          setProfile(undefined); setProfileAttempt(previous => previous+1);
        }}>Try again</button></p>}
        {!profile && <EsportsContentSkeleton label="Loading team report" variant="table"/>}
        {data && (section === "matches" || section === "team") && rows === "error" && <p className={s.note}>Could not load the team’s scorecards. <button type="button" onClick={() => {
          setAttempt(previous => previous + 1);
        }}>Try again</button></p>}
        {data && section === "matches" && series.length > 0 && <section className={s.detailPanel}>
          <h3 className={s.resultsHeading}>Series</h3>
          <ul className={s.stageList}>{series.map(row => <li key={row.id}><EsportsReportTrigger
            onClick={() => onInspectEntity({kind:"match",id:row.id,label:row.label,stageId})}>{row.label}</EsportsReportTrigger></li>)}</ul>
        </section>}
        {data && section === "matches" && !series.length && rows !== "error" && (!rows && stageId ? <EsportsContentSkeleton label="Loading team match results" variant="table"/>
          : !rows?.length ? <EsportsEmptyState title="No scorecards yet" description="No scorecards have been published for this team in this view."/>
            : <>
              <div className={s.resultsHeading}><h3>Match results</h3>
                <p><span>{rows.length} published {rows.length === 1 ? "scorecard" : "scorecards"}</span>
                  <strong>{wins} {wins === 1 ? "win" : "wins"}</strong></p>
              </div>
              <ul className={s.teamHistory} aria-label="Team match results">
                {rows.map((row, index) => {
                  const { match } = row;
                  const { title: mapName, number } = matchCardTitle(match.label);
                  const art = matchMapArtwork(game, mapName);
                  const won = match.teamId === teamId && match.detail === "Match winner";
                  const detailId = `${title}-match-${index}`;
                  return <li key={match.id}>
                    <button type="button" className={s.historyCard} data-winner={won || undefined}
                      data-map-game={art ? game : undefined} onClick={() => onInspectMatch(match,stageId)}
                      aria-label={`View ${match.label} scorecard${won ? ", winner" : ""}`} aria-describedby={detailId}>
                      {art && <MatchMapOverlay art={art} className={s.historyArt}/>}
                      <span className={s.historyIdentity}>
                        <span className={s.matchNumber} aria-hidden="true">{number?.padStart(2, "0") ?? <FlagCheckeredIcon size={17}/>}</span>
                        <span className={s.historyTitle}>
                          <span className={s.historyMapLine}><strong>{mapName}</strong>
                            {won && <MatchWinnerBadge booyah={game === "ffmax"} className={s.winnerBadge}/>}
                          </span>
                          {match.playedOn && <time className={s.matchDate} dateTime={match.playedOn}>{formatEsportsDate(match.playedOn)}</time>}
                        </span>
                      </span>
                      <span className={s.historyMetrics} id={detailId}>
                        <span><small>{row.order === "placement" ? "Place" : "Points rank"}</small><strong>#{row.rank}</strong></span>
                        <span><small>Finish points</small><strong>{competitionValue(row.finishPoints)}</strong></span>
                        <span><small>Match points</small><strong>{competitionValue(row.total)}</strong></span>
                      </span>
                      <span className={s.cardArrow} aria-hidden="true"><ArrowUpRightIcon size={17}/></span>
                    </button>
                  </li>;
                })}
              </ul>
            </>)}
        {data && section === "team" && <section className={s.detailPanel}>
          <header className={s.resultsHeading}><h3>Team stats</h3>{stage && <p>{stage.name}</p>}</header>
          {statCards.length ? <dl className={s.statGrid}>{statCards.map(([label,value],index) => <div key={`${label}-${index}`}><dt>{label}</dt><dd>{competitionValue(value)}</dd></div>)}</dl>
            : <EsportsEmptyState compact title="Team stats pending"/>}
          {Array.isArray(rows) && rows.length > 0 && <Suspense fallback={<EsportsContentSkeleton label="Loading team charts" variant="table"/>}>
            <TeamReportCharts rows={rows}/>
          </Suspense>}
          {!rows && stageId && <EsportsContentSkeleton label="Loading chart scorecards" variant="table"/>}
        </section>}
        {data && section === "players" && <section className={s.detailPanel}>
          <header className={s.resultsHeading}><h3>Player stats</h3>{stage && <p>{stage.name}</p>}</header>
          {stage?.players.length && orderedColumns.length ? <Suspense fallback={<EsportsContentSkeleton label="Loading player stats" variant="cards"/>}>
            <PlayerReportCards players={stage.players} columns={orderedColumns}
              onInspect={(id,name) => onInspectEntity({kind:"player",id,teamId,label:name,stageId})}/>
          </Suspense>
            : <EsportsEmptyState compact title="Player stats pending" description="No stats have been published for this stage."/>}
        </section>}
        {data && section === "stages" && <section className={s.detailPanel}>
          <header className={s.resultsHeading}><h3>Event stages</h3></header>
          {data.stages.length ? <ul className={s.stageList}>{data.stages.map(item => <li key={item.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => onInspectEntity({kind:"stage",id:item.id,label:item.name})}>
              <strong>{item.name}</strong><span>{item.groups.join(" · ")}</span><ArrowUpRightIcon size={16} aria-hidden="true"/>
            </button>
          </li>)}</ul> : <EsportsEmptyState title="Stage participation pending"/>}
        </section>}
        {data && section === "info" && <section className={s.detailPanel}>
          <header className={s.resultsHeading}><h3>Team info</h3></header>
          {(data.team.code || data.team.countryCode || data.team.qualification) && <dl className={s.teamFacts}>
            {data.team.code && <div><dt><IdentificationBadgeIcon size={17} aria-hidden="true"/>Team code</dt><dd>{data.team.code}</dd></div>}
            {data.team.countryCode && <div><dt><GlobeHemisphereWestIcon size={17} aria-hidden="true"/>Country</dt>
              <dd><TeamNationalityFlag countryCode={data.team.countryCode} visible={flags}/>{teamCountryName(data.team.countryCode)}</dd></div>}
            {data.team.qualification && <div><dt><TreeStructureIcon size={17} aria-hidden="true"/>Entry route</dt><dd>{data.team.qualification}</dd></div>}
          </dl>}
          <EventRoster className={s.teamInfoRoster} players={data.team.roster} onInspect={player => onInspectEntity({kind:"player",id:player.id,teamId,label:player.name,stageId})}/>
        </section>}
      </div>
      {shareTarget && stageId && <footer className={s.actions}><EsportsShareLink href={shareTarget(stageId)} label="Share team results"/></footer>}
  </>;
}
