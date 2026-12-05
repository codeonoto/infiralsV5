"use client";

import { useMemo, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, ChartBarIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import { competitionCombinedStageStatistics, competitionPlayerStageTotals, competitionPlayerStatistics } from "@/lib/esports/competition-overview";
import { competitionMetricLabel as metricLabel, competitionPlayerMetricColumns, competitionStatMatches, statMetricOptions } from "@/lib/esports/competition-stat-filters";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { CompetitionTable, CompetitionTeamName, competitionValue } from "./competition-presentation";
import { EsportsSelect } from "./esports-select";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EsportsEmptyState } from "./esports-empty-state";
import { EventOverviewPanel } from "./event-overview-section";
import { ReportRadar } from "./competition-report-radar";
import { StudioEditorToggle } from "./studio/studio-editor-ui";
import type { EntityReport } from "./competition-report-dialog";
import archive from "./event-archive.module.css";
import styles from "./competition-viewer-controls.module.css";
import actions from "./esports-report-actions.module.css";

const pageSize = 25;
const all = (label: string) => ({ value: "", label });
const initial = { query: "", team: "", stage: "", day: "", map: "", match: "" };
const views = [["players", "Players"], ["teams", "Teams"], ["compare", "Compare"]] as const;
const metricOrder = ["matches","eliminations","kills","deaths","damage","knocks","assists",
  "survivalSeconds","averageSurvivalSeconds","mostEliminations","zeroEliminationMatches","fivePlusEliminationMatches"];
type View = typeof views[number][0];
type Sort = { key:string; order:"asc" | "desc" };
type StatRow = { id:string; teamId:string; stageId:string; playerId?:string; name:string; team:string; stage:string;
  matchId:string | null; matchLabel:string; date?:string; map?:string; metrics:Record<string,number | null> };

function statValue(row:StatRow,key:string) {
  switch(key) {
    case "player": return row.name;
    case "team": return row.team;
    case "stage": return row.stage;
    case "match": return row.matchLabel;
    default: return row.metrics[key];
  }
}

function CompareStatistics({ rows, teamMode }: { rows:StatRow[]; teamMode:boolean }) {
  const [picks,setPicks] = useState([{team:"",record:""},{team:"",record:""}]);
  const [acrossStages,setAcrossStages] = useState(false);
  const [perMatch,setPerMatch] = useState(false);
  const first = rows.find(row => row.id === picks[0].record && row.teamId === picks[0].team);
  const hasMultipleStages = new Set(rows.map(row=>row.stageId)).size > 1;
  const sameScope = (row:StatRow) => first?.stageId === row.stageId && first?.matchId === row.matchId;
  const available = rows.filter(row => row.id !== first?.id && (acrossStages || sameScope(row)));
  const second = available.find(row => row.id === picks[1].record && row.teamId === picks[1].team);
  const canAverage = Boolean(first && second && !first.matchId && (first.metrics.matches ?? 0)>0 && (second.metrics.matches ?? 0)>0);
  const showPerMatch = perMatch && canAverage;
  function update(index:number,team:string,record:string) {
    setPicks(previous => {
      if (index === 1) return [previous[0],{team,record}];
      const keepSecond = acrossStages && previous[1].record !== record;
      return [{team,record},keepSecond ? previous[1] : {team:"",record:""}];
    });
  }
  const additive = new Set(["eliminations","damage","knocks","assists","kills","deaths","points"]);
  function value(row:StatRow,key:string) {
    const amount = row.metrics[key];
    const matches = row.metrics.matches;
    return showPerMatch && additive.has(key) ? amount != null && matches && matches > 0 ? amount/matches : null : amount;
  }
  const metrics = first && second ? statMetricOptions([first,second]) : [];
  const pairs = first && second ? [...new Set([...metricOrder,...metrics])].flatMap(key => {
    const left=value(first,key), right=value(second,key);
    return left == null || right == null ? [] : [{key,left,right,label:metricLabel(key)+(showPerMatch && additive.has(key) ? " / match" : "")}];
  }) : [];
  const axes = pairs.filter(({key,left,right}) => key!=="matches" && left>=0 && right>=0 && left+right>0).slice(0,6);
  const caption = (row:StatRow) => [row.name,row.stage,row.matchLabel].filter(Boolean).join(" · ");
  return <>
    {hasMultipleStages && <div className={`${styles.compareToggle} ${styles.compareScopeToggle}`}>
      <StudioEditorToggle label="Compare across stages" checked={acrossStages} onChange={checked => {
        setAcrossStages(checked);
        if (!checked && (!second || !sameScope(second))) update(1,"","");
      }}/>
    </div>}
    <div className={styles.comparePicks}>
      {picks.map((pick,index) => {
        const pool = index === 0 ? rows : available;
        const teams = [...new Map(pool.map(row=>[row.teamId,row.team]))].map(([value,label])=>({value,label}));
        const records = pool.filter(row=>row.teamId===pick.team);
        return <fieldset key={index}><legend>{index ? "Second record" : "First record"}</legend>
          <EsportsSelect label="Team" menuAppearance="profile" value={pick.team} options={teams} disabled={index===1&&!acrossStages&&!first}
            onValueChange={team => {
              const options=pool.filter(row=>row.teamId===team);
              update(index,team,teamMode && options.length===1 ? options[0].id : "");
            }}/>
          <EsportsSelect label={teamMode ? "Stage record" : "Player"} menuAppearance="profile" value={pick.record}
            options={records.map(row=>({value:row.id,label:caption(row)}))} disabled={!pick.team}
            onValueChange={record=>update(index,pick.team,record)}/>
        </fieldset>;
      })}
    </div>
    {!first || !second ? <EsportsEmptyState title={first&&!available.length ? "No comparable records" : "Select two records"}
      description={acrossStages ? "Pick a team and a published record on each side."
        : first&&!available.length ? "Choose a first record with another published entry in the same stage or match."
          : "Pick a team on each side, then select a record from the same stage or match."}/> :
      <div className={styles.compareResult}>
        <div className={styles.compareToggle}><StudioEditorToggle label="Show per-match averages" checked={showPerMatch}
          disabled={!canAverage} onChange={setPerMatch}/></div>
        {axes.length >= 3 && <figure className={styles.compareFigure}>
          <div className={styles.compareRadarGrid}>{[first,second].map((row,index)=><div key={row.id}>
            <strong>{caption(row)}</strong><ReportRadar name={caption(row)+" comparison radar"} axes={axes.map(axis=>({
              key:axis.key,label:metricLabel(axis.key),ratio:(index===0?axis.left:axis.right)/Math.max(axis.left,axis.right),
            }))}/>
          </div>)}</div>
          <figcaption>Both charts use the same scale. The higher value sets the outer edge for each metric.</figcaption>
        </figure>}
        {pairs.length ? <div className={styles.compareTable}><CompetitionTable caption="Statistics comparison"
          columns={["Metric",caption(first),caption(second)]} rows={pairs.map(row=>[row.label,competitionValue(row.left),competitionValue(row.right)])}/></div>
          : <EsportsEmptyState title="No shared metrics" description="These records have no published metrics in common."/>}
      </div>}
  </>;
}

export function CompetitionPlayerStats({ event, sectionLayout, onInspect, onInspectReport }: {
  event: Competition; sectionLayout: string; onInspect: (id: string) => void; onInspectReport?: (report: EntityReport) => void;
}) {
  const [view,setView] = useState<View>("players");
  const [scope,setScope] = useState<"stage"|"match">("stage");
  const [compareTeams,setCompareTeams] = useState(false);
  const [mergeStages,setMergeStages] = useState(false);
  const [filter,setFilter] = useState(initial);
  const [sort,setSort] = useState<Sort>({key:"",order:"desc"});
  const [page,setPage] = useState(0);
  const data=useMemo(()=>{
    const teams=new Map(event.teams.map(team=>[team.id,team]));
    const stages=new Map(event.stages.map(stage=>[stage.id,stage.name]));
    const matches=competitionStatMatches(event);
    function project(row:{id:string;teamId:string;stageId:string;metrics:StatRow["metrics"];playerId?:string;matchId?:string|null}):StatRow{
      const team=teams.get(row.teamId);
      const match=row.matchId ? matches.get(row.matchId) : undefined;
      const player = team?.roster.find(p=>p.id===row.playerId);
      return {...row,playerId:player?.id,team:team?.name??"Team",name:row.playerId ? player?.name??"Player" : team?.name??"Team",
        stage:stages.get(row.stageId)??"Stage",matchId:row.matchId??null,matchLabel:match?.label??"",date:match?.date,map:match?.map};
    }
    const playerStages=competitionPlayerStageTotals(event);
    const teamStages=event.teamStatistics??[];
    return {totals:playerStages.map(project),
      matches:competitionPlayerStatistics(event).filter(row=>row.matchId!==null).map(project),teams:teamStages.map(project),
      allPlayers:competitionCombinedStageStatistics(playerStages).map(project),
      allTeams:competitionCombinedStageStatistics(teamStages).map(project)};
  },[event]);
  const teamMode=view==="teams" || view==="compare" && compareTeams;
  const isMatch=!teamMode && (scope==="match" || !data.totals.length && data.matches.length>0);
  const canCombineStages=view!=="compare" && !isMatch && event.stages.length>1;
  const combineStages=canCombineStages && mergeStages && !filter.stage;
  const source=teamMode ? (combineStages ? data.allTeams : data.teams)
    : isMatch ? data.matches : combineStages ? data.allPlayers : data.totals;
  const query=filter.query.trim().toLocaleLowerCase();
  const scoped=source.filter(row=>(!filter.stage||row.stageId===filter.stage)&&(!filter.team||row.teamId===filter.team));
  const matches=[...new Map(scoped.flatMap(row=>row.matchId ? [[row.matchId,row] as const] : []))];
  const dates=[...new Set(matches.flatMap(([,row])=>row.date??[]))].sort();
  const maps=[...new Set(matches.flatMap(([,row])=>row.map??[]))].sort();
  const filtered=scoped.filter(row=>(!filter.match||row.matchId===filter.match)&&(!filter.day||row.date===filter.day)
    &&(!filter.map||row.map===filter.map)&&(!query||row.name.toLocaleLowerCase().includes(query)||row.team.toLocaleLowerCase().includes(query)));
  const metrics=statMetricOptions(combineStages ? (teamMode ? data.teams : data.totals) : source);
  const metricColumns=teamMode ? metrics : competitionPlayerMetricColumns(event.format,metrics,event.metricOrder?.player,true);
  const orderedMetrics=metricOrder.filter(key=>metricColumns.includes(key));
  const columns=[...(teamMode ? ["team"] : ["player","team"]), ...(!combineStages ? ["stage"] : []), ...(isMatch ? ["match"] : []),
    ...new Set([...orderedMetrics,...metricColumns])];
  const labels:Record<string,string>={player:"Player",team:"Team",stage:"Stage",match:"Match"};
  const identityWidths:Record<string,number>={player:136,team:184,stage:104,match:140};
  const columnLabels=columns.map(key=>labels[key]??metricLabel(key));
  const columnWidths=columns.map((key,index)=>identityWidths[key]??Math.max(86,Math.min(126,50+columnLabels[index].length*5)));
  const rows=columns.includes(sort.key) ? filtered.toSorted((a,b)=>{
    const left=statValue(a,sort.key),right=statValue(b,sort.key);
    if(left==null||right==null)return Number(left==null)-Number(right==null);
    const diff=typeof left==="number"&&typeof right==="number"?left-right:String(left).localeCompare(String(right),undefined,{numeric:true});
    return sort.order==="asc"?diff:-diff;
  }) : filtered;
  const pages=Math.max(1,Math.ceil(rows.length/pageSize)), current=Math.min(page,pages-1);
  const clear=()=>{setFilter(initial);setPage(0);};
  const resetView=()=>{clear();setSort({key:"",order:"desc"});};
  const update=(value:Partial<typeof initial>)=>{setFilter(previous=>({...previous,...value}));setPage(0);};
  const canClear=Object.values(filter).some(Boolean);
  const reset=<button type="button" className={actions.action} disabled={!canClear} onClick={clear}>Clear filters</button>;
  const choice=(label:string,value:string,options:{value:string;label:string}[],change:(value:string)=>void)=>
    <EsportsSelect label={label} value={value} options={options} onValueChange={change} menuAppearance="profile"/>;
  const scopeButtons=!teamMode && data.totals.length>0 && data.matches.length>0 && <div className={styles.statModes} role="group" aria-label="Statistics scope">
    {(["stage","match"] as const).map(key=><button key={key} type="button" className={actions.action} aria-pressed={scope===key}
      onClick={()=>{setScope(key);resetView();}}>{key==="stage"?"Stage totals":"Match stats"}</button>)}
  </div>;
  function cell(row:StatRow,key:string){
    if(key==="team")return <CompetitionTeamName event={event} id={row.teamId} onInspect={onInspect}/>;
    const report=key==="player"&&row.playerId ? {kind:"player" as const,id:row.playerId,teamId:row.teamId,label:row.name,stageId:combineStages ? undefined : row.stageId}
      : key==="stage" ? {kind:"stage" as const,id:row.stageId,label:row.stage}
      : key==="match"&&row.matchId ? {kind:"match" as const,id:row.matchId,label:row.matchLabel||"Match report",stageId:row.stageId} : null;
    const value=competitionValue(statValue(row,key));
    return <span className={key in labels ? styles.statIdentity : styles.statNumber}>
      {report&&onInspectReport ? <EsportsReportTrigger onClick={()=>onInspectReport(report)}>{report.label}</EsportsReportTrigger>
        : <span>{value}</span>}
    </span>;
  }
  return <div className={sectionLayout}><EventOverviewPanel title="Statistics" detail={view!=="compare" ? `${rows.length.toLocaleString("en-IN")} records` : undefined}>
    <div className={styles.statsTools}>
      <div className={styles.statViewTabs} role="group" aria-label="Statistics views">{views.map(([id,label])=>
        <button key={id} type="button" className={actions.action} aria-pressed={view===id} onClick={()=>{setView(id);resetView();}}>{label}</button>)}</div>
      {view==="compare" && <div className={styles.statModes} role="group" aria-label="Compare by">
        <button type="button" className={actions.action} aria-pressed={!compareTeams} onClick={()=>setCompareTeams(false)}>Compare players</button>
        <button type="button" className={actions.action} aria-pressed={compareTeams} onClick={()=>setCompareTeams(true)}>Compare teams</button>
      </div>}
      <div className={styles.statSummary}>{scopeButtons}
        {canCombineStages && <div className={`${styles.compareToggle} ${styles.combineToggle}`}>
          <StudioEditorToggle label="Combine stage totals" checked={combineStages} onChange={checked => {
            setMergeStages(checked);
            update({stage:""});
          }}/>
        </div>}
        {view!=="compare" && reset}
      </div>
      {view!=="compare" && <div className={styles.statFilters}>
        <label className={styles.statSearch}><span>{teamMode?"Find a team":"Find a player"}</span><span><MagnifyingGlassIcon size={16} aria-hidden="true"/>
          <input type="search" value={filter.query} onChange={e=>update({query:e.target.value})} placeholder={teamMode?"Team name":"Player or team"}/></span></label>
        {event.stages.length>1 && choice("Stage",filter.stage,[all("All stages"),...event.stages.map(stage=>({value:stage.id,label:stage.name}))],stage=>{
          if (stage && !isMatch) setMergeStages(false);
          update({stage,day:"",map:"",match:""});
        })}
        {choice("Team",filter.team,[all("All teams"),...event.teams.map(team=>({value:team.id,label:team.name}))],team=>update({team,day:"",map:"",match:""}))}
        {isMatch&&dates.length>1&&choice("Match day",filter.day,[all("All days"),...dates.map(value=>({value,label:formatEsportsDate(value)}))],day=>update({day,match:""}))}
        {isMatch&&maps.length>1&&choice("Map",filter.map,[all("All maps"),...maps.map(value=>({value,label:value}))],map=>update({map,match:""}))}
        {isMatch&&matches.length>0&&choice("Match",filter.match,[all("All matches"),...matches.filter(([,row])=>(!filter.day||row.date===filter.day)&&(!filter.map||row.map===filter.map))
          .map(([value,row])=>({value,label:[row.stage,row.matchLabel||"Match report"].join(" · ")}))],match=>update({match}))}
      </div>}
    </div>
    {view==="compare" ? (source.length ? <CompareStatistics key={teamMode?"teams":isMatch?"match":"stage"} rows={source} teamMode={teamMode}/>
      : <EsportsEmptyState title="No records to compare" description="Statistics have not been published for this view."/>)
      : rows.length>0 ? <div className={styles.statTable} data-team-stats={teamMode||undefined}>
        <CompetitionTable caption={teamMode?"Team statistics results":"Player statistics results"} columns={columnLabels}
          columnWidths={columnWidths}
          sort={{column:columns.indexOf(sort.key),order:sort.order,onChange:index=>{
            const key=columns[index];
            setSort({key,order:key===sort.key ? sort.order==="asc"?"desc":"asc" : key in labels?"asc":"desc"});
          }}}
          rows={rows.slice(current*pageSize,(current+1)*pageSize).map(row=>columns.map(key=>cell(row,key)))}/>
      </div> : <EsportsEmptyState announce title={source.length ? teamMode?"No matching teams":"No matching players" : "Statistics pending"}
        description={source.length?"Try a different search or filter.":"Statistics have not been published for this view."}
        icon={<ChartBarIcon size={24}/>} action={source.length>0&&canClear?reset:undefined}/>}
    {view!=="compare"&&pages>1&&<nav className={archive.pagination} aria-label="Statistics pages">
      <button type="button" aria-label="Previous rows" disabled={!current} onClick={()=>setPage(current-1)}><CaretLeftIcon size={16}/></button>
      <span>Page {current+1} of {pages}</span>
      <button type="button" aria-label="Next rows" disabled={current+1===pages} onClick={()=>setPage(current+1)}><CaretRightIcon size={16}/></button>
    </nav>}
  </EventOverviewPanel></div>;
}
