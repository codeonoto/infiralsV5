import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, CalendarBlankIcon, CaretDownIcon, FlagCheckeredIcon, ListBulletsIcon, TreeStructureIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import { competitionStagePaths, progressionPaths } from "@/lib/esports/competition-progression";
import { competitionSwissRecord } from "@/lib/esports/competition-swiss";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { CompetitionTable, CompetitionTeamName } from "./competition-presentation";
import { EsportsEmptyState } from "./esports-empty-state";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EsportsSelect } from "./esports-select";
import { EventOverviewPanel } from "./event-overview-section";
import { QualificationPaths } from "./qualification-paths";
import s from "./competition-progression.module.css";
import actions from "./esports-report-actions.module.css";

export function CompetitionProgression({ event, stageId, pathname, onStageChange, onInspect, onInspectStage, onInspectMatch }: {
  event: Competition; stageId: string; pathname: string; onStageChange: (stage:string) => void;
  onInspect: (id:string, stageId:string) => void;
  onInspectStage?: (id:string,label:string) => void;
  onInspectMatch?: (id:string,label:string,stageId:string) => void;
}) {
  const stages = new Map(event.stages.map(stage => [stage.id, stage]));
  const series = new Map(event.series.map(match => [match.id, match]));
  const teams = new Map(event.teams.map(team => [team.id, team.name]));
  const matchLabel = (match: Competition["series"][number]) =>
    match.teamIds.map(id => id ? teams.get(id) ?? "TBD" : "TBD").join(" vs ");
  const stageLink = (id: string, label: string) => onInspectStage
    ? <EsportsReportTrigger onClick={() => onInspectStage(id,label)}>{label}</EsportsReportTrigger>
    : <Link href={`${pathname}?${new URLSearchParams({tab:"matches",stage:id})}`}>{label}<ArrowUpRightIcon size={13} aria-hidden="true"/></Link>;
  const matchLink = (match: Competition["series"][number]) => onInspectMatch
    ? <EsportsReportTrigger onClick={() => onInspectMatch(match.id,matchLabel(match),match.stageId)}>{matchLabel(match)}</EsportsReportTrigger>
    : <Link href={`${pathname}?${new URLSearchParams({tab:"matches",stage:match.stageId,match:match.id})}#series-${encodeURIComponent(match.id)}`}>
      {matchLabel(match)}<ArrowUpRightIcon size={13} aria-hidden="true"/></Link>;
  const selected = stages.has(stageId) ? event.stages.filter(stage => stageId === stage.id) : event.stages;
  const routes = event.stages.flatMap(stage => (stage.advancement ?? []).map(route => ({ stage, route })));
  const stagePaths = competitionStagePaths(event.stages,event.progressionFinalStageId);
  const matchPaths = stagePaths.length ? [] : progressionPaths([...series.keys()], event.series.flatMap(match => {
    const next = match.destinations?.length ? match.destinations : match.nextSeriesId ? [{ outcome:"win", seriesId:match.nextSeriesId }] : [];
    return next.map(edge => ({ from:match.id, to:edge.seriesId, label:edge.outcome === "win" ? "Winner advances" : "Loser advances" }));
  }));
  const hasPaths = stagePaths.length > 0 || matchPaths.length > 0;
  const [view,setView] = useState<"map" | "list">(hasPaths ? "map" : "list");
  const knownTeams = (ids: readonly string[]) => ids.filter(id => teams.has(id));
  const filter = stages.size > 1 && <div className={s.filter}>
    <EsportsSelect label="Stage" menuAppearance="profile" value={stages.has(stageId) ? stageId : "all"} onValueChange={onStageChange}
      options={[{value:"all",label:"All stages"},...event.stages.map(stage => ({value:stage.id,label:stage.name}))]}/>
  </div>;

  const stageCards = selected.length === 0 ? <EsportsEmptyState title="Stages pending" description="The event schedule has not been published."
      icon={<TreeStructureIcon size={24}/>}/> : <div className={s.stages}>
      {selected.map(stage => {
        const paths = routes.filter(path => path.stage.id === stage.id || (stageId === stage.id && path.route.targetStageId === stage.id));
        const bracket = event.series.filter(match => match.stageId === stage.id && (match.destinations?.length || match.nextSeriesId));
        const swiss = competitionSwissRecord(event, stage);
        const groups = stage.groups?.filter(group => group.teamIds.length > 0) ?? [];
        const boards = event.standings.filter(board => board.stageId === stage.id);
        const recordedTeams = [...new Set(boards.flatMap(board => board.rows.map(row => row.teamId)))];
        const teamLists = groups.length > 0 ? groups : recordedTeams.length ? [{ name:"Recorded teams", teamIds:recordedTeams }] : [];
        const dates = [...new Set([stage.schedule?.startsOn,stage.schedule?.endsOn].flatMap(date => date ? [date] : []))];
        const match = boards.length === 1 ? boards[0].throughMatch : null;
        return <section key={stage.id} className={s.stage} aria-label={stage.name}>
          <header className={s.stageHeader}>
            <h3>{stageLink(stage.id,stage.name)}</h3>
            <div className={s.stageMeta}>
              {dates.length > 0 && <span><CalendarBlankIcon size={15} aria-hidden="true"/>{dates.map(formatEsportsDate).join(" – ")}</span>}
              {groups.length > 0 && <span>{groups.length} {groups.length === 1 ? "group" : "groups"}</span>}
              {recordedTeams.length > 0 && <span>{recordedTeams.length} {recordedTeams.length === 1 ? "recorded team" : "recorded teams"}</span>}
              {match != null && match > 0 && <span>Through match {match}</span>}
            </div>
          </header>
          {teamLists.length > 0 && <details className={s.groups} open={stages.size === 1 || undefined}>
            <summary><span>Stage teams</span><CaretDownIcon size={16} aria-hidden="true"/></summary>
            <div className={s.groupGrid}>{teamLists.map(group =>
              <section key={group.name}>{groups.length > 0 && <h4>{group.name}</h4>}
                <ul className={s.teams}>{group.teamIds.map(id => <li key={id}><CompetitionTeamName event={event} id={id}
                  onInspect={id => onInspect(id,stage.id)}/></li>)}</ul>
              </section>)}</div>
          </details>}
          {(paths.length > 0 || bracket.length > 0) && <div className={s.routeGrid}>
            {paths.map(({ stage: source, route }, index) => {
              const target = stages.get(route.targetStageId);
              return <article key={`${source.id}:${route.targetStageId}:${index}`} className={s.route}>
                <header className={s.routeHeader}>
                  {source.id !== stage.id && <>{stageLink(source.id,source.name)}<ArrowRightIcon size={15} aria-hidden="true"/></>}
                  <h4>{target ? stageLink(target.id,target.name) : "Next stage"}</h4>
                  <span className={s.routeBadge}>{route.places} {route.places === 1 ? "place" : "places"}
                    {route.scope === "group" ? " per group" : route.scope === "day" ? " per day" : ""}</span>
                </header>
                <div className={s.routeNotes}>
                  <p>{route.label}</p>
                  {route.points && <span>{route.points === "carry" ? "Points carry over" : "Points reset"}</span>}
                </div>
                {route.teamIds.length > 0 && <div className={s.qualifiers}>
                  <h5>Confirmed teams <span>{route.teamIds.length}</span></h5>
                  <ul className={s.teams}>{route.teamIds.map(id => <li key={id}>
                    <CompetitionTeamName event={event} id={id} onInspect={id => onInspect(id,source.id)}/>
                  </li>)}</ul>
                </div>}
              </article>;
            })}
            {bracket.map(match => <article className={s.route} key={match.id}>
              <header className={s.routeHeader}><FlagCheckeredIcon size={17} aria-hidden="true"/><h4>{matchLink(match)}</h4>
                {match.score.every(value => value !== null) && <span className={s.routeBadge}>{match.score.join("–")}</span>}
              </header>
              <ul className={s.destinations}>
                {(match.destinations?.length ? match.destinations : match.nextSeriesId ? [{ outcome:"win" as const, seriesId:match.nextSeriesId, slot:0 }] : []).map(edge => {
                  const target = series.get(edge.seriesId);
                  return target && <li key={`${edge.outcome}:${edge.seriesId}:${edge.slot}`}>
                    <span>{edge.outcome === "win" ? "Winner" : "Loser"}</span><ArrowRightIcon size={15} aria-hidden="true"/>{matchLink(target)}
                  </li>;
                })}
              </ul>
            </article>)}
          </div>}
          {swiss.length > 0 && <div className={s.swiss}>
            <h4>Swiss results</h4>
            <CompetitionTable caption={`${stage.name} Swiss record`} columns={["Team","Wins","Losses","Draws"]}
              rows={swiss.map(row => [<CompetitionTeamName key={row.id} event={event} id={row.id}
                onInspect={id => onInspect(id,stage.id)}/>,row.wins,row.losses,row.draws])}/>
          </div>}
          {!paths.length && !bracket.length && !swiss.length && stage.rules.length > 0 &&
            <ul className={s.rules}>{stage.rules.map(rule => <li key={rule}>{rule}</li>)}</ul>}
        </section>;
      })}
    </div>;
  return <EventOverviewPanel title="Road to final" detail={`${stages.size} ${stages.size === 1 ? "stage" : "stages"}`} action={view==="list" && filter}>
    <nav className={s.progressionTabs} aria-label="Road to Final views">
      <button className={actions.action} type="button" aria-pressed={view==="map"} onClick={()=>setView("map")}><TreeStructureIcon size={16} aria-hidden="true"/>Journey map</button>
      <button className={actions.action} type="button" aria-pressed={view==="list"} onClick={()=>setView("list")}><ListBulletsIcon size={16} aria-hidden="true"/>Stage list</button>
    </nav>
    {view==="map" && stagePaths.length > 0 && <QualificationPaths destinations={stagePaths}
      node={id => stageLink(id,stages.get(id)!.name)} selected={id => id === stageId}
      stageName={id => stages.get(id)!.name} teamCount={event.teams.length}
      teamName={id=>teams.get(id)}
      stageTeams={id => knownTeams([
        ...event.standings.filter(board => board.stageId === id).flatMap(board => board.rows.map(row => row.teamId)),
        ...(stages.get(id)?.groups ?? []).flatMap(group => group.teamIds),
      ])}
      team={(id,stage) => <CompetitionTeamName event={event} id={id} onInspect={id => onInspect(id,stage)}/>}/>}
    {view==="map" && matchPaths.length > 0 && <QualificationPaths destinations={matchPaths}
      node={id => matchLink(series.get(id)!)} stageName={id => matchLabel(series.get(id)!)}
      selected={id => series.get(id)?.stageId === stageId}/>}
    {view==="list" && stageCards}
    {view==="map" && !hasPaths && <EsportsEmptyState title="Qualification routes pending"
      description="Open Stage list to see the published stages." icon={<TreeStructureIcon size={24}/>}/>}
  </EventOverviewPanel>;
}
