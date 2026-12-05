"use client";

import { EsportsEmptyState } from "./esports-empty-state";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CalendarBlankIcon, FlagCheckeredIcon, ListBulletsIcon, TreeStructureIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { CompetitionEntityReportData } from "@/lib/esports/competition-entity-report";
import { esportsIsoDay, formatEsportsDate, formatEsportsDateTime } from "@/lib/esports/date-time";
import { competitionMetricLabel } from "@/lib/esports/competition-stat-filters";
import { matchMapArtwork } from "@/lib/esports/match-map-artwork";
import type { EntityReport, ReportEvent } from "./competition-report-dialog";
import { CompetitionMatchSheet } from "./competition-match-sheet";
import { MatchMapOverlay } from "./competition-match-card-parts";
import { CompetitionRailMatchCard } from "./competition-rail-match-card";
import { CompetitionTeamName } from "./competition-team-name";
import { PlayerStageRadar } from "./competition-report-radar";
import { EsportsContentSkeleton } from "./esports-content-skeleton";
import { EsportsReportHeader } from "./esports-report-header";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EsportsSelect } from "./esports-select";
import { EventLogo } from "./event-logo";
import { TeamNationalityFlag } from "./team-nationality-flag";
import actions from "./esports-report-actions.module.css";
import s from "./competition-match-sheet.module.css";
import seriesStyles from "./competition-series.module.css";
import styles from "./competition-entity-sheet.module.css";

type Navigate = {
  onInspect: (report: EntityReport) => void;
  onInspectTeam: (teamId: string, stageId: string, name?: string) => void;
};
type ReportData<T extends CompetitionEntityReportData["type"]> = Extract<CompetitionEntityReportData,{type:T}>;
const statuses: Record<string,string> = { scheduled:"Scheduled", live:"Live", completed:"Completed", reported:"Reported" };
const numbers = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className={s.detailPanel}><h3 className={s.resultsHeading}>{title}</h3>{children}</section>;
}

function MetricGrid({ metrics, order = [] }: { metrics: Record<string,number | null>; order?: string[] }) {
  const keys = [...new Set([...order, ...Object.keys(metrics)])].filter(key => metrics[key] != null);
  return keys.length > 0 && <dl className={s.statGrid + " " + styles.metrics}>{keys.map(key =>
    <div key={key}><dt>{competitionMetricLabel(key)}</dt><dd>{numbers.format(metrics[key]!)}</dd></div>)}</dl>;
}

function ReportTeam({ team, flags, onClick }: {
  team: ReportData<"series">["teams"][number]; flags: boolean; onClick: () => void;
}) {
  return <EsportsReportTrigger onClick={onClick}><span className={styles.team}>
    <TeamNationalityFlag countryCode={team.countryCode} visible={flags}/>
    {team.logo && <span className={styles.logo}><EventLogo src={team.logo} width={29} height={29}/></span>}
    {team.name}
  </span></EsportsReportTrigger>;
}

function dateLabel(value: string) {
  return value.includes("T") ? formatEsportsDateTime(value) : formatEsportsDate(value);
}

function StageDetails({ data, id, game, hideScores, onInspect, onInspectTeam }: Navigate & {
  data: ReportData<"stage">; id: string; game: ReportEvent["game"]; hideScores?: boolean;
}) {
  const sections = [
    ["matches","Matches",FlagCheckeredIcon,data.matches.length],
    ["schedule","Schedule",CalendarBlankIcon,data.schedule],
    ["groups","Groups",UsersThreeIcon,data.groups?.length],
    ["routes","Advancement",TreeStructureIcon,data.advancement?.length],
    ["rules","Rules",ListBulletsIcon,data.rules.length],
  ] as const;
  const available = sections.filter(([, , , available]) => Boolean(available));
  const [section,setSection] = useState(available[0]?.[0]);
  const [limit,setLimit] = useState(18);
  const [day,setDay] = useState("all");
  const content = useRef<HTMLDivElement>(null);
  const days = data.schedule?.days ?? [];
  const selectedDay = days.find(item => String(item.day)===day);
  const matches = selectedDay ? data.matches.filter(match => match.dayNumber != null
    ? match.dayNumber===selectedDay.day : Boolean(match.startsAt && esportsIsoDay(match.startsAt)===selectedDay.date)) : data.matches;
  function changeDay(value:string) {
    setDay(value);
    setLimit(18);
    setSection("matches");
    content.current?.scrollTo({top:0});
  }
  return <>
    {available.length > 0 && <nav className={`${s.reportTabs} ${styles.stageTabs}`} aria-label="Stage report sections">
      {available.map(([key,label,Icon]) => <button className={s.reportTab} type="button" key={key} aria-pressed={section === key}
        onClick={() => {setSection(key);content.current?.scrollTo({top:0});}}><Icon size={15} aria-hidden="true"/><span>{label}</span></button>)}
    </nav>}
    <div className={s.body} ref={content}><div className={styles.sections}>
    {section==="schedule" && data.schedule && <ReportSection title="Schedule"><ul className={styles.stageSchedule}>
      {data.schedule.days?.length ? data.schedule.days.map(day => <li key={day.day}>
        <button className={styles.scheduleDay} type="button" aria-label={`View Day ${day.day} matches`} onClick={()=>changeDay(String(day.day))}>
        <CalendarBlankIcon size={21} aria-hidden="true"/><div><strong>Day {day.day}</strong>
          <time dateTime={day.date}>{formatEsportsDate(day.date)}</time></div>
        <span><b>{day.matches}</b> {day.matches === 1 ? "match" : "matches"}</span><ArrowRightIcon size={16} aria-hidden="true"/>
        </button>
      </li>) : <li><CalendarBlankIcon size={21} aria-hidden="true"/><div><strong>Stage dates</strong>
        <span>{[...new Set([data.schedule.startsOn,data.schedule.endsOn])].map(formatEsportsDate).join(" – ")}</span></div></li>}
    </ul></ReportSection>}
    {section==="matches" && <ReportSection title="Stage matches">
      {days.length > 0 && <div className={styles.stageMatchTools}>
        <EsportsSelect label="Match day" value={day} options={[{value:"all",label:"All days"},...days.map(item=>({
          value:String(item.day),label:`Day ${item.day} · ${formatEsportsDate(item.date)}`,
        }))]} onValueChange={changeDay} menuAppearance="profile"/>
        {selectedDay && <button className={actions.action} type="button" onClick={()=>{
          setSection("schedule");content.current?.scrollTo({top:0});
        }}><ArrowLeftIcon size={15} aria-hidden="true"/>Back to schedule</button>}
      </div>}
      {matches.length === 0 && <EsportsEmptyState compact title="No published matches for this day"/>}
      <ul className={styles.stageMatches}>{matches.slice(0,limit).map(match => {
        const winner = hideScores ? undefined : match.winner;
        return <li key={match.id}>
          <CompetitionRailMatchCard variant="stage" game={game} label={match.label} map={match.map} number={match.number}
            status={statuses[match.status] ?? match.status} date={match.startsAt} winner={Boolean(winner)}
            team={winner && <CompetitionTeamName id={winner.id} event={{
              game, showTeamFlags:data.flags, teams:[{...winner,roster:[]}],
              media:{teamLogos:winner.logo ? { [winner.id]:winner.logo } : undefined},
            }} onInspect={() => onInspectTeam(winner.id,id,winner.name)}/>}
            points={winner ? {total:match.points,finish:match.finishPoints} : undefined} openLabel={`Open ${match.label}`}
            onOpen={() => onInspect({kind:"match",id:match.id,label:match.label,stageId:id})}/>
          {!!match.maps?.length && <ul className={styles.seriesMaps}>{match.maps.map(map => {
            const art = matchMapArtwork(game,map.name);
            return <li key={map.id}>{art && <MatchMapOverlay art={art} className={styles.stageMatchArt}/>}
              <strong>{map.name}</strong>{!hideScores && map.winner && <span>Winner <b>{map.winner}</b></span>}
            </li>;
          })}</ul>}
        </li>;
      })}</ul>
      {matches.length > limit && <div className={styles.more}><button type="button" className={actions.action} onClick={() => setLimit(limit + 18)}>Show more matches</button></div>}
    </ReportSection>}
    {section==="groups" && <ReportSection title="Groups"><div className={styles.groups}>{data.groups?.map(group => <section className={styles.group} key={group.name}>
      <header><h4>{group.name}</h4><span>{group.teams.length} {group.teams.length === 1 ? "team" : "teams"}</span></header>
      <ul className={styles.stageTeamGrid}>{group.teams.map(team => <li key={team.id}><ReportTeam team={team} flags={data.flags}
        onClick={() => onInspectTeam(team.id,id,team.name)}/></li>)}</ul>
    </section>)}</div></ReportSection>}
    {section==="routes" && <ReportSection title="Advancement"><ul className={styles.stageRoutes}>{data.advancement?.map((route,index) => <li key={index}>
      <header><ArrowRightIcon size={18} aria-hidden="true"/><h4>{route.target
        ? <EsportsReportTrigger onClick={() => onInspect({kind:"stage",id:route.stageId,label:route.target!})}>{route.target}</EsportsReportTrigger>
        : "Next stage"}</h4><span>{route.places} {route.places === 1 ? "place" : "places"}{route.scope === "group" ? " per group" : route.scope === "day" ? " per day" : ""}</span></header>
      <p>{route.label}{route.points && <small>{route.points === "carry" ? "Points carry over" : "Points reset"}</small>}</p>
      {route.teams.length>0 && <ul className={styles.stageTeamGrid} aria-label="Confirmed qualifiers">
        {route.teams.map(team => <li key={team.id}><ReportTeam team={team} flags={data.flags} onClick={()=>onInspectTeam(team.id,id,team.name)}/></li>)}
      </ul>}
    </li>)}</ul></ReportSection>}
    {section==="rules" && <ReportSection title="Stage rules"><ul className={styles.stageRules}>{data.rules.map((rule,index) => <li key={index}><span aria-hidden="true"/>{rule}</li>)}</ul></ReportSection>}
    {!available.length && <EsportsEmptyState title="Stage details pending"/>}
  </div></div></>;
}

function PlayerDetails({ data, game, initialStage, onInspect }: {
  data: ReportData<"player">; game:ReportEvent["game"]; initialStage?: string; onInspect: Navigate["onInspect"];
}) {
  const [selection,setSelection] = useState(initialStage);
  const [limit,setLimit] = useState(12);
  const stage = data.stages.find(item => item.id === selection) ?? data.stages.at(-1);
  if (!stage) return <EsportsEmptyState title="Player statistics pending" description="No statistics have been published for this player." />;
  const radar = stage.radar ?? [];
  return <div className={styles.sections}>
    <ReportSection title="Stage totals">
      <div className={styles.playerStageTools}>
        {data.stages.length > 1 ? <EsportsSelect label="Stage" value={stage.id} menuAppearance="profile"
          options={data.stages.map(item => ({value:item.id,label:item.name}))} onValueChange={id => { setSelection(id); setLimit(12); }}/>
          : <div className={styles.singleStage}><span>Stage</span><strong>{stage.name}</strong></div>}
        <EsportsReportTrigger onClick={() => onInspect({kind:"stage",id:stage.id,label:stage.name})}>Stage details</EsportsReportTrigger>
      </div>
      <div className={styles.playerStageTotals}>
        {stage.metrics && <MetricGrid metrics={stage.metrics} order={data.metricOrder}/>}
        {radar.length >= 3 && radar.some(axis => axis.ratio !== null) && <figure className={styles.playerRadar}>
          <PlayerStageRadar name={data.player.name + " · " + stage.name + " performance radar"} axes={radar}/>
          <figcaption>Each axis uses the team’s highest recorded value in this stage.
            {radar.some(axis => axis.ratio === null) && " Blank axes have no recorded value."}</figcaption>
        </figure>}
      </div>
    </ReportSection>
    {stage.matches.length > 0 && <ReportSection title="Match statistics">
      <ul className={styles.playerMatches}>{stage.matches.slice(0,limit).map(match => {
        const art = match.map ? matchMapArtwork(game,match.map) : undefined;
        const label = match.label ?? "Match statistics";
        return <li key={match.id}>
          <div className={styles.playerMatchHeading}>
            {art && <MatchMapOverlay art={art} className={styles.playerMatchArt}/>}
            <h4>{match.label ? <EsportsReportTrigger onClick={() => onInspect({kind:"match",id:match.matchId,label,stageId:stage.id})}>{label}</EsportsReportTrigger> : label}</h4>
          </div>
          <MetricGrid metrics={match.metrics} order={data.metricOrder}/>
        </li>;
      })}</ul>
      {stage.matches.length > limit && <div className={styles.more}><button type="button" className={actions.action} onClick={() => setLimit(limit + 12)}>Show more matches</button></div>}
    </ReportSection>}
  </div>;
}

function MatchDetails({ data, hideScores, onInspectTeam, onInspect }: Navigate & {
  data: ReportData<"series" | "fixture">; hideScores?: boolean;
}) {
  const series = data.type === "series" ? data.series : undefined;
  const advantage = series?.mapAdvantage?.findIndex(value => value > 0) ?? -1;
  const teamName = (id: string | null) => data.teams.find(team => team.id === id)?.name;
  return <div className={styles.sections}>
    <ReportSection title="Teams"><ul className={styles.rows}>{data.teams.map(team => <li key={team.id}><div className={styles.rowHeader}>
      <ReportTeam team={team} flags={data.flags} onClick={() => onInspectTeam(team.id,data.stage.id,team.name)}/>
      {data.type === "series" && !hideScores && data.series.score[data.series.teamIds.indexOf(team.id)] != null &&
        <strong className={styles.score}>{data.series.score[data.series.teamIds.indexOf(team.id)]}</strong>}
    </div></li>)}</ul>{!data.teams.length && <EsportsEmptyState title="Teams pending"/>}</ReportSection>
    {!hideScores && !!series?.veto?.length && <ReportSection title="Map veto"><ol className={styles.rows}>
      {series.veto.map((step,index) => <li key={index}>{step}</li>)}
    </ol></ReportSection>}
    {!!series?.maps.length && <ReportSection title="Maps"><ul className={styles.rows}>
      {!hideScores && advantage >= 0 && <li>{teamName(series.teamIds[advantage])} started with a {series.mapAdvantage?.[advantage]}-map advantage.</li>}
      {series.maps.map(map => <li key={map.id}><div className={styles.rowHeader}><strong>{map.name}</strong>
        <span>{[map.mode, !hideScores && map.winnerId && teamName(map.winnerId)].filter(Boolean).join(" · ")}</span>
        {!hideScores && map.score.every(score => score != null) && <strong className={styles.score}>{map.score.join(" : ")}</strong>}
      </div>
        {!hideScores && !!map.players?.length && <div className={styles.picks}>{map.players.map(player => <EsportsReportTrigger key={player.teamId + ":" + player.playerId}
          onClick={() => onInspect({kind:"player",id:player.playerId,teamId:player.teamId,label:player.label,stageId:data.stage.id})}>
          {player.label} · {player.agent}
        </EsportsReportTrigger>)}</div>}
        {!hideScores && !!map.roundWinners?.length && <details className={seriesStyles.rounds}><summary>Round winners</summary><ol>
          {map.roundWinners.map((winner,index) => <li key={index} data-side={winner === series.teamIds[0] ? "a" : "b"}
            title={teamName(winner)} aria-label={"Round " + (index+1) + ", " + (teamName(winner) ?? "Team")}>
            {index+1}<strong>{winner === series.teamIds[0] ? "A" : "B"}</strong>
          </li>)}
        </ol></details>}
      </li>)}
    </ul></ReportSection>}
  </div>;
}

export function CompetitionEntitySheet({ event, report, title, matchesPath, hideScores, onClose, onInspect, onInspectTeam }: Navigate & {
  event: ReportEvent; report: EntityReport; title: string; matchesPath: string; hideScores?: boolean; onClose: () => void;
}) {
  const [data,setData] = useState<CompetitionEntityReportData | "missing" | "error">();
  const [attempt,setAttempt] = useState(0);
  const { id:entityId, kind } = report;
  const teamId = kind === "player" ? report.teamId : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ game:event.game, event:event.id, kind, id:entityId });
    if (teamId) params.set("team",teamId);
    async function load() {
      try {
        const response = await fetch("/api/esports/report?" + params,{ signal:controller.signal });
        const value = response.ok ? await response.json() as CompetitionEntityReportData : response.status === 404 ? "missing" : "error";
        if (!controller.signal.aborted) setData(value);
      } catch {
        if (!controller.signal.aborted) setData("error");
      }
    }
    void load();
    return () => controller.abort();
  },[event.id,event.game,kind,entityId,teamId,attempt]);

  const result = typeof data === "object" ? data : undefined;
  const inspectStage = (id: string, label: string) => onInspect({kind:"stage",id,label});
  if (result?.type === "scorecard") {
    const card = result.card;
    const match = result.result ?? {id:card.id,label:report.label,date:card.date,detail:"Match results"};
    const context = { ...event, showTeamFlags:result.flags, teams:result.teams.map(team => ({...team,roster:[]})),
      media:{teamLogos:Object.fromEntries(result.teams.flatMap(team => team.logo ? [[team.id,team.logo]] : []))},
      stages:result.stage.name ? [{id:result.stage.id,name:result.stage.name}] : [] };
    return <CompetitionMatchSheet event={context} match={match} stageId={card.stageId} matchesPath={matchesPath}
      initialScorecard={card} title={title} onClose={onClose} onInspectStage={inspectStage} onInspectTeam={onInspectTeam}/>;
  }
  const fixture = result?.type === "fixture" ? result.fixture : undefined;
  const series = result?.type === "series" ? result.series : undefined;
  const stage = result?.type === "fixture" || result?.type === "series" ? result.stage : undefined;
  const date = series?.startsAt ?? fixture?.startsAt;
  const name = result?.type === "player" ? result.player.name : result?.type === "stage" ? result.name : fixture?.label ?? report.label;
  return <>
    <EsportsReportHeader title={title} name={name} context={event.name} onClose={onClose}>
      {result?.type === "player" && <dl className={s.reportContext}>
        <div><dt>Team</dt><dd><EsportsReportTrigger onClick={() => onInspectTeam(result.team.id,report.stageId ?? "",result.team.name)}>{result.team.name}</EsportsReportTrigger></dd></div>
        {result.player.role && <div><dt>Role</dt><dd>{result.player.role}{result.player.isIgl && !/igl/i.test(result.player.role) ? " · IGL" : ""}</dd></div>}
      </dl>}
      {result?.type === "stage" && <dl className={s.reportContext}>
        {result.format && <div><dt>Format</dt><dd>{result.format}</dd></div>}
        {result.matches.length > 0 && <div><dt>Matches</dt><dd>{result.matches.length}</dd></div>}
        {result.schedule && <div><dt>Dates</dt><dd>{[...new Set([result.schedule.startsOn,result.schedule.endsOn])].map(formatEsportsDate).join(" – ")}</dd></div>}
      </dl>}
      {(fixture || series) && <dl className={s.reportContext}>
        {stage?.name && <div><dt>Stage</dt><dd><EsportsReportTrigger onClick={() => inspectStage(stage.id,stage.name!)}>{stage.name}</EsportsReportTrigger></dd></div>}
        <div><dt>Status</dt><dd>{series ? statuses[series.status] : fixture?.cancelled ? "Cancelled" : "Scheduled"}</dd></div>
        {date && <div><dt>Starts</dt><dd><time dateTime={date}>{dateLabel(date)}</time></dd></div>}
        {series?.bestOf && <div><dt>Format</dt><dd>Best of {series.bestOf}</dd></div>}
      </dl>}
    </EsportsReportHeader>
    {result?.type === "stage" ? <StageDetails data={result} id={entityId} game={event.game} hideScores={hideScores}
      onInspect={onInspect} onInspectTeam={onInspectTeam}/> : <div className={s.body} aria-busy={!data}>
      {!data && <EsportsContentSkeleton label="Loading report" variant="table"/>}
      {data === "missing" && <EsportsEmptyState title="Report unavailable"/>}
      {data === "error" && <p className={s.note}>Could not load this report. <button type="button" onClick={() => {setData(undefined);setAttempt(attempt+1);}}>Try again</button></p>}
      {result?.type === "player" && <PlayerDetails data={result} game={event.game} initialStage={report.stageId} onInspect={onInspect}/>}
      {(result?.type === "fixture" || result?.type === "series") && <MatchDetails data={result} hideScores={hideScores} onInspect={onInspect} onInspectTeam={onInspectTeam}/>}
    </div>}
    {(fixture?.broadcastUrl || fixture?.teamListImageUrl || fixture?.resultImageUrl || series?.sourceUrl) && <footer className={s.actions}>
      {[[fixture?.broadcastUrl,"Watch broadcast"],[fixture?.teamListImageUrl,"Team list"],[fixture?.resultImageUrl,"Result graphic"],[series?.sourceUrl,"Match source"]].map(([href,label]) =>
        href && <a key={label} className={actions.action} href={href} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRightIcon size={15} aria-hidden="true"/></a>)}
    </footer>}
  </>;
}
