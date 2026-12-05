"use client";
import Image from "next/image";
import { TeamNationalityFlag } from "../team-nationality-flag";
import { showTeamFlags } from "@/lib/esports/team-nationality";
import { useMemo,useState } from "react";
import { CheckCircleIcon,ClipboardTextIcon,DownloadSimpleIcon,PlusIcon,MagnifyingGlassIcon,WarningCircleIcon,XIcon } from "@phosphor-icons/react";
import { parseStudioResults,resultsCsv } from "@/lib/esports/studio-tools";
import type { StudioDocument,StudioMatch,StudioPlayerResult } from "@/lib/esports/studio-model";
import { notify } from "@/components/ui/site-toaster";
import { StudioNumberInput } from "./studio-number-input";
import medal from "../esports-finishes.module.css";
import s from "./studio.module.css";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorTable, StudioFilePicker } from "./studio-editor-ui";
import { EsportsSelect } from "../esports-select";
import { stageEntrants } from "@/lib/esports/studio-stage-plan";
export function downloadStudioFile(name:string,text:string,type="text/csv"){
  const url=URL.createObjectURL(new Blob([text],{type})),anchor=document.createElement("a");anchor.href=url;anchor.download=name;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function StudioMatchEditor({document:d,match,edit}:{document:StudioDocument;match:StudioMatch;edit:(fn:(d:StudioDocument)=>void)=>void}){
  const [search,setSearch]=useState(""),[incomplete,setIncomplete]=useState(false),[paste,setPaste]=useState<string|null>(null),[pane,setPane]=useState<"teams"|"players">("teams"),[playerTeam,setPlayerTeam]=useState(match.results[0]?.teamId??"");
  const [scoreFile, setScoreFile] = useState("");
  const update=(fn:(m:StudioMatch)=>void)=>edit(value=>{const m=value.matches.find(m=>m.id===match.id);if(m)fn(m);});
  const rows=match.results.filter(r=>{const team=d.event.archive!.teams.find(t=>t.id===r.teamId);return (!incomplete||r.rank===null||r.eliminations===null)&&`${team?.name} ${team?.code}`.toLowerCase().includes(search.toLowerCase());});
  const stage=d.event.archive!.stages.find(s=>s.id===match.stageId)!;
  const eligible=d.event.archive!.teams.filter(t=>stageEntrants(d,stage).includes(t.id));
  const ready=match.results.filter(r=>r.rank!==null&&r.eliminations!==null).length;
  const duplicates=match.results.flatMap(r=>r.rank!==null&&match.results.filter(n=>n.rank===r.rank).length>1?[r.teamId]:[]);
  const parsed=useMemo(()=>paste===null?null:parseStudioResults(paste,d,match),[paste,d,match]);
  const activePlayerTeam=match.results.some(r=>r.teamId===playerTeam)?playerTeam:match.results[0]?.teamId??"",team=d.event.archive!.teams.find(t=>t.id===activePlayerTeam),players=team?.roster.filter(p=>!p.isStaff)??[];
  function playerValue(id:string,key:Exclude<keyof StudioPlayerResult,"playerId"|"teamId">,value:string){update(m=>{m.playerResults??=[];let row=m.playerResults.find(r=>r.playerId===id);if(!row){row={teamId:activePlayerTeam,playerId:id,eliminations:null,damage:null,knocks:null,assists:null};m.playerResults.push(row);}row[key]=value===""?null:Number(value);});}
  function changePaste(value: string | null) {
    setPaste(value);
    setScoreFile("");
  }

  function applyScores() {
    if (!parsed) return;
    if (parsed.errors.length) { notify.error(parsed.errors.slice(0, 2).join(" ")); return; }
    update(match => { match.results = match.results.map(row => parsed.rows.find(item => item.teamId === row.teamId) ?? row); });
    changePaste(null);
    notify.success("Team results applied to the draft.");
  }
  return <section className={s.resultsEditor}>
    <div className={s.matchProgress} data-tone={ready===match.expectedTeams&&!duplicates.length?"green":"orange"}><span>{ready===match.expectedTeams&&!duplicates.length?<CheckCircleIcon size={16} aria-hidden="true"/>:<WarningCircleIcon size={16} aria-hidden="true"/>}{ready} / {match.expectedTeams} results entered</span><div role="progressbar" aria-label="Match result completeness" aria-valuenow={Math.min(ready,match.expectedTeams)} aria-valuemin={0} aria-valuemax={match.expectedTeams}><span style={{width:`${Math.min(100,ready/Math.max(1,match.expectedTeams)*100)}%`}}/></div></div>
    <div className={s.tableToolbar}><div className={s.segmented} role="group" aria-label="Score entry mode"><button type="button" aria-pressed={pane==="teams"} onClick={()=>{setPane("teams");}}>Team results</button><button type="button" aria-pressed={pane==="players"} onClick={()=>{setPane("players");}}>Player stats</button></div>
      {pane === "teams" && <StudioEditorButton aria-expanded={paste !== null} onClick={() => changePaste(paste === null ? "" : null)}>
        <ClipboardTextIcon size={16} aria-hidden="true"/>Import scores
      </StudioEditorButton>}
    </div>
    {pane === "teams" && paste !== null && <StudioEditorCard title="Scorecard CSV" actions={<>
      <StudioEditorButton onClick={() => downloadStudioFile(`${d.event.id}-match-${match.number}.csv`, resultsCsv(d, match))}>
        <DownloadSimpleIcon size={16} aria-hidden="true"/>Download CSV
      </StudioEditorButton>
      <StudioFilePicker label="Choose CSV" accept=".csv,text/csv" onFile={async file => {
        if (file.size > 1024 * 1024) { notify.error("Choose a CSV smaller than 1 MB."); return; }
        try {
          setPaste(await file.text());
          setScoreFile(file.name);
        } catch {
          notify.error("Could not read the CSV.");
        }
      }}/>
    </>}>
      <p>Download the template for this match, or paste your spreadsheet rows below. CSV limit 1 MB.</p>
      {scoreFile && <p role="status">{scoreFile} loaded.</p>}
      <StudioEditorField label="Spreadsheet result rows">
        <textarea value={paste} onChange={event => changePaste(event.target.value)} placeholder="Team,Placement,Eliminations,Bonus" rows={5}/>
      </StudioEditorField>
      <div><StudioEditorButton disabled={!paste.trim()} onClick={applyScores}>Apply scores to table</StudioEditorButton></div>
    </StudioEditorCard>}
    {pane==="teams"?<>
      <div className={s.filterBar}><label className={s.searchField}><MagnifyingGlassIcon size={16} aria-hidden="true"/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find team" aria-label="Find team in match"/></label><label className={s.check}><input type="checkbox" checked={incomplete} onChange={e=>setIncomplete(e.target.checked)}/>Incomplete only</label></div>
      <StudioEditorTable label="Team score entry" className={s.tableWrap} onPaste={e=>{const text=e.clipboardData.getData("text");if(/[\t\n]/.test(text)){e.preventDefault();setPaste(text);}}}><table className={s.scoreTable}><caption className={s.srOnly}>Match {match.number} team results</caption><thead><tr><th scope="col">Team</th><th scope="col">Place</th><th scope="col">Elims</th><th scope="col">Bonus</th><th scope="col">Points</th><th scope="col"><span className={s.srOnly}>Remove</span></th></tr></thead><tbody>{rows.map(r=>{const team=d.event.archive!.teams.find(t=>t.id===r.teamId)!;return <tr key={r.teamId} className={medal.medalRow} data-medal={r.rank!==null&&r.rank<=3&&!duplicates.includes(r.teamId)?r.rank:undefined} data-invalid={duplicates.includes(r.teamId)||undefined}><th scope="row"><span className={s.team}><TeamNationalityFlag countryCode={team.countryCode} visible={showTeamFlags(d.event.archive!.teams)}/>{team.logoSrc&&<Image src={team.logoSrc} style={{background:team.logoBackground??"#28292e"}} alt="" width={32} height={32} unoptimized/>}<span>{team.code}<small>{team.name}</small></span></span></th>{(["rank","eliminations","bonus"] as const).map(key=><td key={key}><StudioNumberInput label={`${team.name} ${key==="rank"?"placement":key}`} min={key==="rank"?1:0} max={key==="rank"?match.expectedTeams:key==="eliminations"?200:1000} invalid={key==="rank"&&duplicates.includes(r.teamId)} value={r[key]} onChange={value=>update(m=>{const row=m.results.find(n=>n.teamId===r.teamId)!;if(key==="bonus")row.bonus=value??0;else row[key]=value;})}/></td>)}<td className={s.total}>{r.rank===null||r.eliminations===null?"—":(d.event.archive!.placementPoints[String(r.rank)]??0)+r.eliminations+r.bonus}</td><td><button type="button" className={s.iconButton} aria-label={`Remove ${team.name} from lobby`} onClick={()=>update(m=>{m.results=m.results.filter(n=>n.teamId!==r.teamId);m.playerResults=m.playerResults?.filter(p=>p.teamId!==r.teamId);})}><XIcon size={14}/></button></td></tr>;})}{!rows.length&&<tr><td colSpan={6} className={s.empty}>{match.results.length?"No matching teams.":"Add the teams playing this match."}</td></tr>}</tbody></table></StudioEditorTable>
      {!stage.teamIds&&<div className={s.lobby}><EsportsSelect label="Add to lobby" value="choose" options={[{value:"choose",label:"Select team"},...eligible.filter(t=>!match.results.some(r=>r.teamId===t.id)).map(t=>({value:t.id,label:t.name}))]} onValueChange={teamId=>{if(teamId!=="choose"&&match.results.length<match.expectedTeams)update(m=>{m.results.push({teamId,rank:null,eliminations:null,bonus:0});});}}/><button type="button" disabled={match.results.length>0||eligible.length>match.expectedTeams} onClick={()=>update(m=>{m.results=eligible.map(t=>({teamId:t.id,rank:null,eliminations:null,bonus:0}));})}><PlusIcon size={16}/>Add stage teams</button></div>}
    </>:<><div className={s.fields}><EsportsSelect label="Team" value={activePlayerTeam||"choose"} options={match.results.length?match.results.map(r=>{const t=d.event.archive!.teams.find(t=>t.id===r.teamId)!;return {value:t.id,label:t.name};}):[{value:"choose",label:"No stage teams"}]} onValueChange={setPlayerTeam}/></div><StudioEditorTable label="Player score entry" className={s.tableWrap}><table className={s.playerTable}><caption className={s.srOnly}>Match {match.number} player statistics</caption><thead><tr><th>Player</th><th>Elims</th><th>Damage</th><th>Knocks</th><th>Assists</th></tr></thead><tbody>{players.map(p=>{const row=match.playerResults?.find(r=>r.playerId===p.id);return <tr key={p.id}><th scope="row">{p.name}{p.isIgl&&<small className={s.igl}>IGL</small>}</th>{(["eliminations","damage","knocks","assists"] as const).map(key=><td key={key}><StudioNumberInput label={`${p.name} ${key}`} min={0} max={100000} value={row?.[key]??null} onChange={value=>playerValue(p.id,key,value===null?"":String(value))}/></td>)}</tr>;})}{!players.length&&<tr><td colSpan={5} className={s.empty}>Add this team’s players under Teams & rosters.</td></tr>}</tbody></table></StudioEditorTable></>}
    <label className={s.note}>Update note<textarea value={d.note} onChange={e=>edit(value=>{value.note=e.target.value;})} maxLength={500} rows={2} placeholder="Describe the result update or correction"/></label>
  </section>;
}
