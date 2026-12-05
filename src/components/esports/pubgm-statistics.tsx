"use client";

import Image from "next/image";
import { TeamNationalityFlag } from "./team-nationality-flag";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { useState } from "react";
import { CaretDownIcon, CaretUpIcon, CaretUpDownIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent, EventArchiveTeam } from "@/lib/esports/types";
import { pubgmFinalPlayerStatistics, pubgmFinalTeamStatistics } from "@/lib/esports/pubgm-statistics";
import { EsportsSelect } from "./esports-select";
import { EsportsReportTrigger } from "./esports-report-trigger";
import type { EntityReport } from "./competition-report-dialog";
import s from "./event-archive.module.css";
import medal from "./esports-finishes.module.css";

const playerColumns=[['rank','#'],['name','Player'],['team','Team'],['played','MP'],['finish','Finish'],['average','Avg finish'],['damage','Damage'],['knocks','Knocks'],['assists','Assists'],['contribution','Contribution']] as const;
const teamColumns=[['rank','#'],['team','Team'],['played','MP'],['wins','WWCD'],['finish','Finish'],['position','Position'],['bonus','Bonus'],['total','Total'],['average','Avg finish'],['winRate','Win %']] as const;
type Key=typeof playerColumns[number][0]|typeof teamColumns[number][0];

export function PubgmStatistics({event,onTeamClick,onInspectReport}:{
  event:CompletedEsportsEvent;onTeamClick:(team:EventArchiveTeam)=>void;onInspectReport?:(report:EntityReport)=>void;
}) {
  const players=pubgmFinalPlayerStatistics(event),teams=pubgmFinalTeamStatistics(event);
  const [view,setView]=useState(players.length?'players':'teams');
  const [sort,setSort]=useState<{key:Key;direction:'asc'|'desc'}>({key:players.length?'finish':'total',direction:'desc'});
  const [teamId,setTeamId]=useState('all'),[role,setRole]=useState('all'),[query,setQuery]=useState(''),[page,setPage]=useState(1);
  const a=event.archive!;
  const columns=view==='players'?playerColumns:teamColumns;
  const labelFor=(key:Key,label:string)=>event.game==='ffmax'?(key==='wins'?'Booyah':key==='bonus'?'Head start':label):label;
  const roles=[...new Set(players.map(player=>player.role).filter(role=>role!=='Player'))];
  const numeric=(value:number|null,digits=0)=>value===null?'N/A':new Intl.NumberFormat('en-IN',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
  const teamName=(id:string)=>{const team=a.teams.find(team=>team.id===id)!;return <button type="button" className={s.teamName} onClick={()=>onTeamClick(team)}><TeamNationalityFlag countryCode={team.countryCode} visible={competitionShowsTeamFlags({...event,teams:a.teams})}/><span className={s.logo} style={{background:team.logoBackground}}><Image src={team.logoSrc} alt="" width={36} height={36} unoptimized /></span><span>{team.name}</span></button>;};
  // Only published Grand Finals totals are selectable here; day/map breakdowns belong to scorecards.
  const rows=(view==='players'?players:teams).filter(row=>(teamId==='all'||row.teamId===teamId)&&('role' in row?(role==='all'||row.role===role):true)&&`${row.name} ${a.teams.find(team=>team.id===row.teamId)?.name}`.toLowerCase().includes(query.toLowerCase()));
  const value=(row:typeof rows[number],key:Key):string|number|null=>key==='team'?a.teams.find(team=>team.id===row.teamId)!.name:key in row?(row as unknown as Record<string,string|number|null>)[key]:null;
  const sorted=[...rows].sort((x,y)=>{const l=value(x,sort.key),r=value(y,sort.key);if(l===null||r===null)return l===r?x.rank-y.rank:l===null?1:-1;const result=typeof l==='string'&&typeof r==='string'?l.localeCompare(r):Number(l)-Number(r);return (sort.direction==='asc'?result:-result)||x.rank-y.rank;});
  const pageCount=Math.max(1,Math.ceil(sorted.length/20)),currentPage=Math.min(page,pageCount);
  const switchView=(next:string)=>{setView(next);setSort({key:next==='players'?'finish':'total',direction:'desc'});setRole('all');setPage(1);};
  return <section className={s.panel}>
    <header className={s.panelHeader}><h2>Statistics</h2><span>{event.status?`${event.checkpoint.stage} · ${event.checkpoint.completedMatches} matches recorded`:`Grand Finals · ${event.checkpoint.stageMatchCount} matches`}</span></header>
    <div className={s.segmented} aria-label="Statistics view">{['players','teams'].map(next=><button type="button" key={next} aria-pressed={view===next} onClick={()=>switchView(next)}>{next==='players'?'Players':'Teams'}</button>)}</div>
    <div className={s.filters}>
      <EsportsSelect label="Team" value={teamId} onValueChange={value=>{setTeamId(value);setPage(1);}} options={[{value:'all',label:event.status?'All teams':'All finalists'},...event.checkpoint.teams.map(team=>({value:team.id,label:team.team}))]} />
      {view==='players'&&<EsportsSelect label="Role" value={role} onValueChange={value=>{setRole(value);setPage(1);}} options={[{value:'all',label:'All roles'},...roles.map(role=>({value:role,label:role}))]} />}
      <label className={s.search}><span>Search {view}</span><input aria-label="Search players or teams" value={query} placeholder="Player or team" onChange={e=>{setQuery(e.target.value);setPage(1);}} /></label>
      <span className={s.statisticsScope}>{view==='players'?`${players.length} ${a.playerTotals?.complete?'players':'archived player records'}`:`${teams.length} ${event.status?"teams":"finalists"}`}</span>
    </div>
    <div className={s.tableScroll} role="region" tabIndex={0} aria-label={view==='players'?'Player statistics':'Team statistics'}><table className={s.statisticsTable} data-stat-column={columns.findIndex(([key])=>key===sort.key)+1}>
      <colgroup>{columns.map(([key])=><col key={key} style={{width:key==='name'?170:key==='team'?220:100}} />)}</colgroup>
      <thead><tr>{columns.map(([key,label])=>{const active=key===sort.key;const Icon=active?(sort.direction==='asc'?CaretUpIcon:CaretDownIcon):CaretUpDownIcon;return <th key={key} scope="col" aria-sort={active?(sort.direction==='asc'?'ascending':'descending'):'none'}><button type="button" className={s.sortButton} aria-label={`Sort by ${key==='rank'?'rank':labelFor(key,label)}`} onClick={()=>{setSort({key,direction:active?(sort.direction==='asc'?'desc':'asc'):['rank','name','team'].includes(key)?'asc':'desc'});setPage(1);}}>{labelFor(key,label)}<Icon size={13} aria-hidden="true" /></button></th>;})}</tr></thead>
      <tbody>{sorted.slice((currentPage-1)*20,currentPage*20).map(row=><tr key={row.id} className={medal.medalRow} data-medal={row.rank<=3?row.rank:undefined}>{columns.map(([key])=>key==='team'?<td key={key}>{teamName(row.teamId)}</td>:key==='name'?<th key={key} scope="row"><strong>{onInspectReport && a.teams.find(team => team.id === row.teamId)?.roster.some(player => player.id === row.id)
        ? <EsportsReportTrigger onClick={() => onInspectReport({kind:"player",id:row.id,teamId:row.teamId,label:row.name,stageId:a.playerTotals?.stageId})}>{row.name}</EsportsReportTrigger>
        : row.name}</strong>{'role' in row&&row.role==='IGL'&&<small>IGL</small>}</th>:<td key={key}>{key==='rank'?row.rank:numeric(value(row,key) as number|null,key==='average'?2:['contribution','winRate'].includes(key)?1:0)}{['contribution','winRate'].includes(key)&&value(row,key)!==null?'%':''}</td>)}</tr>)}{!rows.length&&<tr><td colSpan={columns.length}>{view==='players'&&!players.length?'Player totals are not available for this event.':'No results match these filters.'}</td></tr>}</tbody>
    </table></div>
    <div className={s.pagination}><span>Page {currentPage} / {pageCount}</span><button type="button" aria-label="Previous page" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}><CaretLeftIcon size={18} /></button><button type="button" aria-label="Next page" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}><CaretRightIcon size={18} /></button></div>
  </section>;
}
