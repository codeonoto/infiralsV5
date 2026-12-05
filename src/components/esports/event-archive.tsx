"use client";
import { TeamFlagScope, TeamNationalityFlag } from "./team-nationality-flag";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import {StandingsDownload} from "./standings-download";
import {EventTrailers} from "./event-trailers";
import { EventOverviewPanel } from "./event-overview-section";
import { ArchiveEventScoring } from "./event-scoring";
import overview from "./competition-event-layout.module.css";

import { formatEsportsDate,formatEsportsTime } from "@/lib/esports/date-time";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowRightIcon, CaretDownIcon, CaretUpIcon, CaretUpDownIcon, CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon, UsersThreeIcon, MapPinIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent, EventArchiveData, EventArchiveTeam } from "@/lib/esports/types";
import { archiveMatchDay, archivePlayerStats, archiveStandings, initialArchiveFilters, selectArchiveMatches, type ArchiveFilters } from "@/lib/esports/event-archive";
import { nextStatisticsSort, playerStatisticsColumns, teamStatisticsColumns, sortPlayerStatistics, sortTeamStatistics, rankPlayerStatistics, rankTeamStatistics, type StatisticsSort, type PlayerStatisticsKey, type TeamStatisticsKey } from "@/lib/esports/archive-statistics";
import { EsportsSelect } from "./esports-select";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EventRoster } from "./event-roster";
import type { EntityReport } from "./competition-report-dialog";
import medal from "./esports-finishes.module.css";
import { individualAwardSummary } from "./completed-event-results";
import { usePrizeCurrency } from "./prize-currency";
import { TrophyImage } from "./trophy-image";
import s from "./event-archive.module.css";
import { PubgmStatistics } from "./pubgm-statistics";
import { PubgmProgression } from "./pubgm-progression";
import { StageProgression } from "./stage-progression";
import { pubgmFinalPlayerStatistics } from "@/lib/esports/pubgm-statistics";

const date = (value:string) => formatEsportsDate(new Date(value));
const time = (value:string) => formatEsportsTime(new Date(value));
const money = (value:number|null) => value === null ? "N/A" : value;
function TeamName({team,onClick}:{team:EventArchiveTeam;onClick?:(team:EventArchiveTeam)=>void}) {
  const content=<><TeamNationalityFlag countryCode={team.countryCode}/><span className={s.logo} style={{background:team.logoBackground}}>{team.logoSrc?<Image src={team.logoSrc} alt="" width={36} height={36} unoptimized />:<UsersThreeIcon size={22} aria-hidden="true"/>}</span><span>{team.name}</span></>;
  return onClick ? <button className={s.teamName} type="button" onClick={()=>onClick(team)}>{content}</button> : <span className={s.teamName}>{content}</span>;
}
function Panel({title,detail,children}:{title:string;detail?:ReactNode;children:ReactNode}) {
  return <section className={s.panel}><header className={s.panelHeader}><h2>{title}</h2>{detail && <span>{detail}</span>}</header>{children}</section>;
}
function StatisticsHeading<Key extends string>({column,sort,onSort}:{column:{key:Key;label:string};sort:StatisticsSort<Key>;onSort:(key:Key)=>void}) {
  const active=sort.key===column.key;
  const Indicator=active?(sort.direction==="asc"?CaretUpIcon:CaretDownIcon):CaretUpDownIcon;
  return <th scope="col" data-selected-column={active || undefined} aria-sort={active?(sort.direction==="asc"?"ascending":"descending"):"none"}><button type="button" className={s.sortButton} aria-label={`Sort by ${column.key==="rank"?"rank":column.label}`} onClick={()=>onSort(column.key)}>{column.label}<Indicator size={13} aria-hidden="true" /></button></th>;
}
export { EventRoster } from "./event-roster";
type QualificationDiagramStage=Pick<EventArchiveData["stages"][number],"id"|"name"|"startsOn"|"endsOn"|"rules"> & {description?:string};
export function StageRouteDiagram({stage}:{stage:Pick<QualificationDiagramStage,"id"|"name"|"rules">}) {
  const groups=new Map<string,typeof stage.rules>();
  for(const rule of stage.rules) groups.set(rule.group,[...(groups.get(rule.group)??[]),rule]);
  if(!groups.size)return null;
  return <div className={s.routeDiagrams} aria-label={stage.name+" advancement routes"}>{[...groups].map(([group,rules])=><section className={s.routeGroup} key={group}><div className={s.routeSource}><UsersThreeIcon size={18} aria-hidden="true" /><strong>{group==="Stage Rules"?stage.name:group}</strong></div><div className={s.routeFork} data-single={rules.length===1 || undefined} aria-hidden="true" /><ul className={s.routeBranches}>{rules.map((rule,index)=><li key={index} data-stage-route={stage.id} data-destination={rule.destination}><span className={s.routeRank}>{rule.rank}</span><span className={s.routeArrow} aria-hidden="true"><ArrowRightIcon size={15} /></span><strong className={s.routeDestination}>{rule.destination}</strong></li>)}</ul></section>)}</div>;
}
export function EarlierQualificationStages({stages}:{stages:QualificationDiagramStage[]}) {
  if(!stages.length)return null;
  return <details className={s.earlierStages}><summary>Earlier qualification stages<CaretDownIcon size={17} aria-hidden="true" /></summary><div>{stages.map(stage=><section className={s.earlierStage} key={stage.id} id={`stage-${stage.id}`}><header><h3>{stage.name}</h3><time dateTime={stage.startsOn}>{date(stage.startsOn)} – {date(stage.endsOn)}</time></header>{stage.description&&<p>{stage.description}</p>}<StageRouteDiagram stage={stage} /></section>)}</div></details>;
}
export function EventArchiveOverview({event}:{event:CompletedEsportsEvent}) {
  const archive=event.archive;
  return <>
    {archive && <EventOverviewPanel title="Competition details" detail={archive.environment}>
      <dl className={s.facts}><div><dt>Season</dt><dd>{archive.season}</dd></div>
        <div><dt>Format</dt><dd>{archive.mode}</dd></div>
        {archive.maps.length > 0 && <div><dt>Maps</dt><dd>{archive.maps.join(" · ")}</dd></div>}
      </dl>
    </EventOverviewPanel>}
    <ArchiveEventScoring archive={archive}/>
    <EventTrailers event={event}/>
  </>;
}

export function EventArchiveEliminators({event}:{event:CompletedEsportsEvent}) {
  const archive=event.archive;
  if (!archive) return null;
  const finals = event.game==="pubgm" || event.game==="ffmax" || Boolean(archive.playerTotals);
  const top = (finals ? pubgmFinalPlayerStatistics(event)
    : archivePlayerStats(archive,archive.matches,{...initialArchiveFilters(archive),stageId:"all"})).slice(0,5);
  if (!top.length) return null;
  return <EventOverviewPanel title="Top eliminators" detail={finals ? event.checkpoint.stage : "All stages"}>
    <ol className={`${s.topPlayers} ${overview.eliminators}`}>{top.map((player,index) => <li key={player.id} className={medal.medalTile} data-medal={index<3 ? index+1 : undefined}>
      <span>{String(index+1).padStart(2,"0")}</span><div><strong>{player.name}</strong><span>{player.team.name}</span></div>
      <strong>{player.finish}<small>eliminations</small></strong>
    </li>)}</ol>
  </EventOverviewPanel>;
}
export function EventArchiveProgression({event,onTeamClick}:{event:CompletedEsportsEvent;onTeamClick:(team:EventArchiveTeam)=>void}) {
  const archive=event.archive;if(!archive)return null;
  if(event.status==="Ongoing"&&!archive.finalsRoutes?.length)return <Panel title="Road to final" detail="Event in progress"><EarlierQualificationStages stages={archive.stages} /></Panel>;
  if(event.archive?.stages.some(stage=>stage.teamIds))return <StageProgression event={event} onTeamClick={onTeamClick}/>;
  if(event.game==="pubgm"||event.game==="ffmax")return <PubgmProgression event={event} onTeamClick={onTeamClick} />;
  const routes=archive.finalsRoutes??[];
  const final=archive.stages.find(stage=>stage.id.endsWith("grand-finals"));
  const routeIds=new Set(routes.map(route=>route.stageId));
  const earlier=archive.stages.filter(stage=>!routeIds.has(stage.id)&&stage!==final);
  return <Panel title="Road to final" detail={`${routes.map(route=>route.places).join(" + ")} · ${event.checkpoint.teams.length} finalists`}>
    <div className={s.finalsBracket} role="region" aria-label="Qualification playoff bracket">
      <div className={s.qualifierColumn}>{routes.map(route=>{
        const stage=archive.stages.find(stage=>stage.id===route.stageId)!;
        return <section className={s.qualifierCard} key={route.stageId} id={`route-${route.stageId}`}>
          <header><div><h3>{route.title}</h3><time dateTime={stage.endsOn}>{date(stage.startsOn)} – {date(stage.endsOn)}</time></div><span className={s.slotBadge}><strong>{route.places}</strong>Advance</span></header>
          <div className={s.qualifiedTeams}>{route.teamIds.map(id=><TeamName key={id} team={archive.teams.find(team=>team.id===id)!} onClick={onTeamClick} />)}</div>
          <footer>{route.description}</footer><a className={s.finalConnector} href="#archive-grand-finals" aria-label={`${route.places} teams from ${route.title} advance to Grand Finals`}><span>{route.places} to final</span><ArrowRightIcon size={20} aria-hidden="true" /></a>
        </section>;
      })}</div>
      <section className={s.finalsCard} id="archive-grand-finals"><header><TrophyImage size={34} /><div><h3>Grand Finals</h3>{final&&<time dateTime={final.startsOn}>{date(final.startsOn)} – {date(final.endsOn)}</time>}</div><span className={s.slotBadge}><strong>{event.checkpoint.teams.length}</strong>Teams</span></header>
        <div className={s.finalAllocations}>{routes.map(route=><span key={route.stageId}><strong>{route.places}</strong>{route.title}</span>)}</div>
        <div className={s.finalTeamGroups}>{routes.map(route=><section key={route.stageId}><h4>{route.title}</h4><div className={s.qualifiedTeams}>{route.teamIds.map(id=><TeamName key={id} team={archive.teams.find(team=>team.id===id)!} onClick={onTeamClick} />)}</div></section>)}</div>
        <footer><span><MapPinIcon size={17} aria-hidden="true" />{event.checkpoint.venue}</span><div className={s.finalProgress}><span>Matches complete</span><strong>{event.checkpoint.completedMatches} / {event.checkpoint.stageMatchCount}</strong><progress value={event.checkpoint.completedMatches} max={event.checkpoint.stageMatchCount} aria-label="Grand Finals match progress" /></div></footer>
      </section>
    </div>
    <EarlierQualificationStages stages={earlier} />
  </Panel>;
}
function ArchiveFiltersBar({archive,filters,onChange,view}:{archive:EventArchiveData;filters:ArchiveFilters;onChange:(key:keyof ArchiveFilters,value:string)=>void;view:string}) {
  const stageMatches=archive.matches.filter(m=>filters.stageId==="all"||m.stageId===filters.stageId);
  const days=[...new Set(stageMatches.map(archiveMatchDay))].sort();
  const groups=[...new Set(stageMatches.map(m=>m.group))].sort();
  return <div className={s.filters}>
    <EsportsSelect label="Stage" value={filters.stageId} onValueChange={value=>onChange("stageId",value)} options={[...(view!=="standings"?[{value:"all",label:"All stages"}]:[]),...archive.stages.map(stage=>({value:stage.id,label:stage.name}))]} />
    <EsportsSelect label="Day" value={filters.day} onValueChange={value=>onChange("day",value)} options={[{value:"all",label:"All days"},...days.map(day=>({value:day,label:date(day)}))]} />
    <EsportsSelect label="Map" value={filters.map} onValueChange={value=>onChange("map",value)} options={[{value:"all",label:"All maps"},...archive.maps.map(map=>({value:map,label:map}))]} />
    <EsportsSelect label="Group" value={filters.group} onValueChange={value=>onChange("group",value)} options={[{value:"all",label:"All groups"},...groups.map(group=>({value:group,label:group}))]} />
    {view!=="standings"&&<EsportsSelect label="Team" value={filters.teamId} onValueChange={value=>onChange("teamId",value)} options={[{value:"all",label:"All teams"},...archive.teams.map(team=>({value:team.id,label:team.name}))]} />}
    {view==="statistics"&&<EsportsSelect label="Role" value={filters.role} onValueChange={value=>onChange("role",value)} options={[{value:"all",label:"All roles"},{value:"IGL",label:"IGL"},{value:"Assaulter",label:"Assaulter"}]} />}
    <label className={s.search}><span><MagnifyingGlassIcon size={15} aria-hidden="true" />Search</span><input aria-label={view==="statistics"?"Search players or teams":"Search teams"} placeholder={view==="statistics"?"Player or team":"Team name"} value={filters.query} onChange={e=>onChange("query",e.target.value)} /></label>
  </div>;
}

export function EventArchivePanel(props:Parameters<typeof EventArchivePanelContent>[0]) {
  const {event} = props;
  return <TeamFlagScope visible={competitionShowsTeamFlags({...event,teams:event.archive?.teams ?? []})}><EventArchivePanelContent {...props}/></TeamFlagScope>;
}
function EventArchivePanelContent({event,view,onTeamClick,onInspectReport}:{
  event:CompletedEsportsEvent;view:"standings"|"matches"|"teams"|"prizes"|"statistics";
  onTeamClick:(team:EventArchiveTeam)=>void;onInspectReport?:(report:EntityReport)=>void;
}) {
  const {formatPrize}=usePrizeCurrency();
  const archive=event.archive;
  const [filters,setFilters]=useState<ArchiveFilters>(()=>archive?{...initialArchiveFilters(archive),...(view==="statistics"?{stageId:"all"}:event.status?{stageId:archive.stages.find(stage=>stage.name===event.checkpoint.stage)?.id??"all"}:{})}:{stageId:"all",day:"all",map:"all",group:"all",teamId:"all",query:"",role:"all"});
  const [page,setPage]=useState(1);
  const [statsView,setStatsView]=useState(event.status?"teams":"players");
  const [playerSort,setPlayerSort]=useState<StatisticsSort<PlayerStatisticsKey>>({key:"finish",direction:"desc"});
  const [teamSort,setTeamSort]=useState<StatisticsSort<TeamStatisticsKey>>({key:"total",direction:"desc"});
  if(!archive)return null;
  if(view==="statistics"&&(event.game==="pubgm"||event.game==="ffmax"))return <PubgmStatistics event={event} onTeamClick={onTeamClick} onInspectReport={onInspectReport}/>;
  const a=archive;
  const change=(key:keyof ArchiveFilters,value:string)=>{setPage(1);setFilters(previous=>({...previous,[key]:value,...(key==="stageId"?{day:"all",group:"all"}:{})}));};
  const matches=selectArchiveMatches(a,filters);
  const allStandings=archiveStandings(a,matches,filters);
  const standings=allStandings.filter(row=>`${row.team.name} ${row.team.code}`.toLowerCase().includes(filters.query.toLowerCase()));
  const filteredTeams=a.teams.filter(team=>`${team.name} ${team.code} ${team.seedLabel} ${team.roster.map(p=>p.name).join(" ")}`.toLowerCase().includes(filters.query.toLowerCase()));
  const matchRows=matches.filter(match=>!filters.query||match.results.some(row=>{const team=a.teams.find(t=>t.id===row.teamId);return `${team?.name} ${team?.code}`.toLowerCase().includes(filters.query.toLowerCase())}));
  const allPlayers=archivePlayerStats(a,matches,{...filters,query:"",teamId:"all",role:"all"});
  const playerMetricRows=rankPlayerStatistics(allPlayers,playerSort.key);
  const playerRows=sortPlayerStatistics(playerMetricRows,playerSort).filter(player=>(filters.teamId==="all"||player.teamId===filters.teamId)&&(filters.role==="all"||player.role===filters.role)&&`${player.name} ${player.team.name} ${player.team.code}`.toLowerCase().includes(filters.query.toLowerCase()));
  const teamMetricRows=rankTeamStatistics(allStandings,teamSort.key);
  const teamRows=sortTeamStatistics(teamMetricRows,teamSort).filter(row=>`${row.team.name} ${row.team.code}`.toLowerCase().includes(filters.query.toLowerCase()));
  const sortPlayers=(key:PlayerStatisticsKey)=>{setPlayerSort(previous=>nextStatisticsSort(previous,key));setPage(1);};
  const sortTeams=(key:TeamStatisticsKey)=>{setTeamSort(previous=>nextStatisticsSort(previous,key));setPage(1);};
  const pageRows=statsView==="players"?playerRows:standings;
  const pageCount=Math.max(1,Math.ceil((view==="matches"?matchRows.length:pageRows.length)/20));
  const currentPage=Math.min(page,pageCount);
  const pager=<div className={s.pagination}><span>Page {currentPage} / {pageCount}</span><button type="button" aria-label="Previous page" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}><CaretLeftIcon size={18} /></button><button type="button" aria-label="Next page" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}><CaretRightIcon size={18} /></button></div>;
  const teamTable=(rows:(typeof standings[number]&{statisticsRank?:number|null;medalRank?:number})[])=> <div className={s.tableScroll} tabIndex={0} role="region" aria-label="Stage standings"><table className={view==="statistics"?s.statisticsTable:undefined} data-stat-column={view==="statistics"?teamStatisticsColumns.findIndex(column=>column.key===teamSort.key)+1:undefined}>{view==="statistics"&&<colgroup>{teamStatisticsColumns.map(column=><col key={column.key} style={{width:column.width}} />)}</colgroup>}<thead><tr>{view==="statistics"?teamStatisticsColumns.map(column=><StatisticsHeading key={column.key} column={column} sort={teamSort} onSort={sortTeams} />):["#","Team","MP","WWCD","Finish","Position","Total"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.length?rows.map(row=><tr key={row.teamId} className={medal.medalRow} data-medal={view==="statistics"?row.medalRank:row.rank!==null&&row.rank<=3?row.rank:undefined}><td>{(view==="statistics"?row.statisticsRank:row.rank)??"N/A"}</td><th scope="row"><TeamName team={row.team} onClick={onTeamClick} /></th><td>{row.played}</td><td>{row.wins>0?<span className={s.wwcd}><Image src="/dev/esports-artwork/chicken?v=oracle-20261027" alt="" width={22} height={22} unoptimized />× {row.wins}</span>:0}</td><td>{row.finish}</td><td>{row.position}</td><td className={view==="statistics"?undefined:s.total}>{money(row.total)}{row.bonus>0&&<small>{row.bonus} bonus points</small>}</td>{view==="statistics"&&<><td>{(100*row.wins/row.played).toFixed(1)}%</td><td>{(row.finish/row.played).toFixed(2)}</td><td>{row.placementSum===null?"N/A":(row.placementSum/row.played).toFixed(2)}</td></>}</tr>):<tr><td colSpan={view==="statistics"?10:7}>{a.matches.length ? "No teams match these filters." : "Match scorecards are unavailable in this archive."}</td></tr>}</tbody></table></div>;
  if(view==="standings"){
    const lastMatch=[...matches].sort((x,y)=>y.overallNumber-x.overallNumber)[0];
    const checkpoint={...event.checkpoint,stage:a.stages.find(stage=>stage.id===filters.stageId)?.name??"All stages",standingsAfter:lastMatch?.number??event.checkpoint.standingsAfter,standingsDate:lastMatch?archiveMatchDay(lastMatch):event.checkpoint.standingsDate,smashRule:{...event.checkpoint.smashRule,enabled:false},teams:allStandings.filter(row=>row.total!==null&&row.rank!==null).map(row=>({id:row.teamId,rank:row.rank!,team:row.team.name,code:row.team.code,countryCode:row.team.countryCode,logoSrc:row.team.logoSrc,played:row.played,wins:row.wins,eliminations:row.finish,placement:row.position,points:row.total!,bonusPoints:row.bonus,qualifiedThrough:"Direct qualifiers" as const}))};
    return <Panel title="Stage standings" detail={<StandingsDownload data={checkpoint} event={event}/>}><ArchiveFiltersBar archive={a} filters={filters} onChange={change} view={view} />{teamTable(standings)}</Panel>;
  }
  if(view==="teams")return <Panel title={event.game==="ffmax"?"Event rosters":"Participating teams"} detail={`${filteredTeams.length} / ${a.teams.length} teams`}><div className={s.teamToolbar}><label>Search teams or players<input value={filters.query} onChange={e=>change("query",e.target.value)} placeholder="Team, player or seed" /></label><EsportsSelect label="Order" value={statsView} onValueChange={setStatsView} options={[{value:"players",label:"Event finish"},{value:"name",label:"Team name"}]} /></div><div className={s.teamGrid}>{[...filteredTeams].sort((x,y)=>statsView==="name"?x.name.localeCompare(y.name):(x.finalRank??99)-(y.finalRank??99)).map(team=><article className={s.teamCard} key={team.id}><TeamName team={team} onClick={onTeamClick} /><div className={s.teamSeed}><span>{team.seedLabel}</span><span>{team.finalRank?`Event finish #${team.finalRank}`:"Tournament entry"}</span></div><EventRoster players={team.roster} onInspect={onInspectReport && (player => onInspectReport({
    kind:"player",id:player.id,teamId:team.id,label:player.name,stageId:filters.stageId === "all" ? undefined : filters.stageId,
  }))}/></article>)}</div>{!filteredTeams.length&&<p className={s.empty}>No teams match this search.</p>}</Panel>;
  if(view==="matches")return <Panel title="Matches & results" detail={`${matchRows.length} matches`}><ArchiveFiltersBar archive={a} filters={filters} onChange={change} view={view} /><div className={s.matchList}>{matchRows.slice((currentPage-1)*20,currentPage*20).map(match=>{const winner=match.results.find(row=>row.rank===1);const winnerTeam=a.teams.find(t=>t.id===winner?.teamId);return <details className={s.match} key={match.id}><summary aria-haspopup={onInspectReport ? "dialog" : undefined}
    onClick={onInspectReport && (event => { event.preventDefault(); onInspectReport({kind:"match",id:match.id,label:"Match " + match.number + " · " + match.map,stageId:match.stageId}); })}><span className={s.matchNumber}>{String(match.number).padStart(2,"0")}</span><span className={s.matchInfo}><strong>{match.map}</strong><small>{a.stages.find(stage=>stage.id===match.stageId)?.name} · {match.group}</small><time dateTime={match.startsAt}>{date(match.startsAt)}{match.timeKnown!==false&&<> · {time(match.startsAt)}</>} · Overall #{match.overallNumber}</time></span>{winnerTeam&&<span className={s.matchWinner}><span className={s.logo} style={{background:winnerTeam.logoBackground}}><Image src={winnerTeam.logoSrc} alt="" width={30} height={30} unoptimized /></span><strong>{winnerTeam.name}</strong></span>}<span className={s.matchTotal}>{money(winner?.total??null)}<small>Winner points</small></span><CaretDownIcon size={20} aria-hidden="true" /></summary><div className={s.tableScroll} tabIndex={0} role="region" aria-label={`Match ${match.overallNumber} results`}><table><thead><tr>{["Place","Team","Finish","Position","Total"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{[...match.results].sort((x,y)=>x.rank-y.rank).map(row=><tr key={row.teamId}><td>{row.rank}</td><th scope="row"><TeamName team={a.teams.find(t=>t.id===row.teamId)!} onClick={onTeamClick} /></th><td>{row.finish}</td><td>{row.position}</td><td className={s.total}>{money(row.total)}{!!row.bonus&&<small>{row.bonus} bonus points</small>}{row.total===null&&<small>Under review</small>}</td></tr>)}</tbody></table></div></details>})}</div>{!matchRows.length&&<p className={s.empty}>No matches match these filters.</p>}{pager}</Panel>;
  if(view==="statistics")return <Panel title="Statistics" detail={`${matches.length} matches · ${filters.stageId==="all"?"All stages":a.stages.find(stage=>stage.id===filters.stageId)?.name}`}><div className={s.segmented} aria-label="Statistics view">{["players","teams"].map(value=><button type="button" key={value} aria-pressed={statsView===value} onClick={()=>{setStatsView(value);setPage(1)}}>{value==="players"?"Players":"Teams"}</button>)}</div>{statsView==="players"&&a.playerTotals&&<p className={s.coverageNote}>Tournament player totals are available. Day, map and group breakdowns are unavailable; unreported metrics are shown as N/A.</p>}<ArchiveFiltersBar archive={a} filters={filters} onChange={change} view={statsView==="teams"?"team-statistics":view} />{statsView==="players"?<div className={s.tableScroll} tabIndex={0} role="region" aria-label="Player statistics"><table className={s.statisticsTable} data-stat-column={playerStatisticsColumns.findIndex(column=>column.key===playerSort.key)+1}><colgroup>{playerStatisticsColumns.map(column=><col key={column.key} style={{width:column.width}} />)}</colgroup><thead><tr>{playerStatisticsColumns.map(column=><StatisticsHeading key={column.key} column={column} sort={playerSort} onSort={sortPlayers} />)}</tr></thead><tbody>{playerRows.slice((currentPage-1)*20,currentPage*20).map(player=><tr key={player.id} className={medal.medalRow} data-medal={player.medalRank}><td>{player.statisticsRank??"N/A"}</td><th scope="row"><strong>{onInspectReport && player.team.roster.some(person => person.id === player.id)
    ? <EsportsReportTrigger onClick={() => onInspectReport({kind:"player",id:player.id,teamId:player.teamId,label:player.name,stageId:filters.stageId === "all" ? undefined : filters.stageId})}>{player.name}</EsportsReportTrigger>
    : player.name}</strong>{player.role==="IGL"&&<small>IGL</small>}</th><td><TeamName team={player.team} onClick={onTeamClick} /></td><td>{player.played}</td><td>{player.finish}</td><td>{player.average.toFixed(2)}</td><td>{player.max??"N/A"}</td><td>{player.zero??"N/A"}</td><td>{player.fivePlus??"N/A"}</td><td>{player.contribution===null?"N/A":`${player.contribution.toFixed(1)}%`}</td></tr>)}{!playerRows.length&&<tr><td colSpan={10}>{a.players.length?"No player statistics match these filters.":"Per-match player statistics are not available in this event record."}</td></tr>}</tbody></table></div>:teamTable(teamRows.slice((currentPage-1)*20,currentPage*20))}{pager}</Panel>;
  if(view==="prizes"&&event.status)return <Panel title="Prize pool" detail={formatPrize(event.prizePoolInr,event.prizeCurrency)}><p className={s.empty}>Prize winners and individual awards will be confirmed after the event ends.</p></Panel>;
  if(view==="prizes")return <><Panel title="Prize pool" detail={formatPrize(event.prizePoolInr,event.prizeCurrency)}><dl className={s.prizeTotals}><div><dt>Team prizes</dt><dd>{formatPrize(event.teamPrizePoolInr,event.prizeCurrency)}</dd></div><div><dt>Individual awards</dt><dd>{individualAwardSummary(event,formatPrize)}</dd></div></dl><div className={s.tableScroll} tabIndex={0} role="region" aria-label="Team prize distribution"><table><thead><tr><th>Place</th><th>Team</th><th>Prize money</th><th>Qualification</th></tr></thead><tbody>{a.teamPrizes.map(prize=>{const team=a.teams.find(t=>t.id===prize.teamId)!;return <tr key={prize.id} className={medal.medalRow} data-medal={prize.rank<=3?prize.rank:undefined}><td>#{prize.rank}</td><th scope="row"><TeamName team={team} onClick={onTeamClick} /></th><td className={s.total}>{formatPrize(prize.prizeInr,event.prizeCurrency)}</td><td>{team.qualifications.length?team.qualifications.map(name=><span className={s.qualification} key={name}>{name}</span>):"N/A"}</td></tr>})}</tbody></table></div></Panel>{(event.awards.length>0||!!event.teamAwards?.length)&&<><hr className={s.divider} /><Panel title="MVPs & team awards" detail={`${event.awards.length+(event.teamAwards?.length??0)} awards`}><div className={s.tableScroll} tabIndex={0} role="region" aria-label="Individual award prizes"><table><thead><tr><th>Award</th><th>Winner</th><th>Team</th><th>Prize money</th></tr></thead><tbody>{event.awards.map(award=><tr key={award.id}><th scope="row">{award.title}</th><td>{award.playerName}</td><td>{a.teams.find(t=>t.id===award.teamId)?.name}</td><td className={s.total}>{award.rewardLabel??formatPrize(award.prizeInr,event.prizeCurrency)}</td></tr>)}{event.teamAwards?.map(award=><tr key={award.id}><th scope="row">{award.title}</th><td>{a.teams.find(team=>team.id===award.teamId)?.name}</td><td>Team award</td><td className={s.total}>{formatPrize(award.prizeInr,event.prizeCurrency)}</td></tr>)}</tbody></table></div></Panel></>}</>;
  return null;
}
