"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import type { StudioDocument,StudioMatch } from "@/lib/esports/studio-model";
import { studioMatchDay } from "@/lib/esports/studio-day-schedule";
import { studioMaps } from "@/lib/esports/studio-maps";
import { validateStudioMatch } from "@/lib/esports/studio-match-operations";
import { dailyMatchNumber } from "@/lib/esports/studio-match-validation";
import { stageDays, stageLobbies, lobbyEntrants, stageMatchNumber } from "@/lib/esports/studio-stage-plan";
import { notify } from "@/components/ui/site-toaster";
import { EsportsSelect } from "../esports-select";
import { StudioMatchEditor } from "./studio-match-editor";
import s from "./studio.module.css";

export function StudioAddMatch({document:d,existing,container,onClose,onAdd}:{document:StudioDocument;existing?:StudioMatch;container:HTMLElement|null;onClose:()=>void;onAdd:(match:StudioMatch,note:string)=>void}){
  const [working,setWorking]=useState(()=>{
    const value=structuredClone(d),stage=value.event.archive!.stages.find(s=>s.id===value.stageId)!;
    if(!existing){
      const days=stageDays(value,stage),slot=days.flatMap(day=>Array.from({length:day.matches},(_,i)=>({day,daily:i+1}))).find(({day,daily})=>!value.matches.some(m=>m.stageId===stage.id&&studioMatchDay(value,m)===day.day&&dailyMatchNumber(value,m)===daily));
      const day=slot?.day??days[0],daily=slot?.daily??1,lobby=stageLobbies(stage)[0],ids=lobbyEntrants(value,stage,lobby.id);
      value.matches.push({id:value.event.id+"-"+crypto.randomUUID(),stageId:stage.id,number:stageMatchNumber({...stage,days},day.day,daily),day:day.day,dayMatchNumber:daily,map:"",date:day.date,group:lobby.name,lobbyId:lobby.id,expectedTeams:lobby.groupNames.length?ids.length:stage.lobbySize??Math.min(16,ids.length),status:"upcoming",results:ids.map(teamId=>({teamId,rank:null,eliminations:null,bonus:0})),playerResults:[]});
    }
    const match=existing?value.matches.find(m=>m.id===existing.id)!:value.matches.at(-1)!;
    if(match.status==="reported"&&!match.results.length)match.results=lobbyEntrants(value,stage,match.lobbyId).map(teamId=>({teamId,rank:null,eliminations:null,bonus:0}));
    match.day??=studioMatchDay(value,match);match.dayMatchNumber??=value.matches.filter(m=>m.stageId===match.stageId&&m.date===match.date&&m.number<=match.number).length;
    return value;
  }),[pane,setPane]=useState<"details"|"results">("details");
  const match=existing?working.matches.find(m=>m.id===existing.id)!:working.matches.at(-1)!,stage=d.event.archive!.stages.find(s=>s.id===match.stageId)!;
  const days=stageDays(working,stage),day=days.find(day=>day.day===match.day)??days[0],lobbies=stageLobbies(stage);
  const edit=(fn:(value:StudioDocument)=>void)=>setWorking(old=>{const next=structuredClone(old);fn(next);return next;});
  const update=<K extends keyof StudioMatch>(key:K,value:StudioMatch[K])=>edit(d=>{d.matches.find(m=>m.id===match.id)![key]=value;});
  function apply(){
    const errors=validateStudioMatch(working,match);if(errors.length){notify.error(errors[0]);return;}
    onAdd({...match,map:match.map.trim()},working.note);onClose();
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.creationDialog} aria-describedby={undefined}><div className={s.importDialog}>
    <header className={s.creationHeader}><Dialog.Title>{existing?"Edit match "+match.number:"Add match"} · {stage.name}</Dialog.Title><Dialog.Close asChild><button type="button" aria-label="Close match editor"><XIcon size={20}/></button></Dialog.Close></header>
    {<div className={s.dialogTabs} role="group" aria-label="Match editor view"><button type="button" aria-pressed={pane==="details"} onClick={()=>setPane("details")}>Match details</button><button type="button" aria-pressed={pane==="results"} onClick={()=>setPane("results")}>Results</button></div>}
    <div className={s.creationBody}>{match.status==="reported"&&<p>This match is included in verified stage totals. Its complete scorecard is still pending.</p>}
      {pane==="details"?<div className={s.fields}>
        <EsportsSelect label="Map" value={match.map||"choose-map"} options={[{value:"choose-map",label:"Choose map"},...[...new Set([...studioMaps(working),match.map])].filter(Boolean).map(value=>({value,label:value}))]} onValueChange={value=>update("map",value==="choose-map"?"":value)}/>
        <EsportsSelect label="Event day" value={String(match.day)} options={days.map(day=>({value:String(day.day),label:`Day ${day.day} · ${day.date.split("-").reverse().join("-")}`}))} onValueChange={v=>edit(d=>{const m=d.matches.find(m=>m.id===match.id)!,day=days.find(day=>day.day===Number(v))!;m.day=day.day;m.date=day.date;m.dayMatchNumber=Math.min(m.dayMatchNumber??1,day.matches);m.number=stageMatchNumber({...stage,days},m.day,m.dayMatchNumber);})}/>
        <EsportsSelect label="Match number in this day" value={String(match.dayMatchNumber)} options={Array.from({length:day.matches},(_,i)=>({value:String(i+1),disabled:d.matches.some(m=>m.id!==match.id&&m.stageId===stage.id&&studioMatchDay(d,m)===day.day&&dailyMatchNumber(d,m)===i+1),label:`Match ${i+1}${d.matches.some(m=>m.id!==match.id&&m.stageId===stage.id&&studioMatchDay(d,m)===day.day&&dailyMatchNumber(d,m)===i+1)?" · already recorded":""}`}))} onValueChange={v=>edit(d=>{const m=d.matches.find(m=>m.id===match.id)!;m.dayMatchNumber=Number(v);m.number=stageMatchNumber({...stage,days},m.day!,Number(v));})}/>
        <label>Match number in this stage<input readOnly value={match.number}/></label>
        <EsportsSelect label="Lobby / group combination" value={match.lobbyId??lobbies.find(l=>l.name===match.group)?.id??lobbies[0].id} options={lobbies.map(l=>({value:l.id,label:l.name}))} onValueChange={id=>edit(d=>{const m=d.matches.find(m=>m.id===match.id)!,l=lobbies.find(l=>l.id===id)!,ids=lobbyEntrants(d,stage,id);m.lobbyId=id;m.group=l.name;m.expectedTeams=l.groupNames.length?ids.length:stage.lobbySize??Math.min(16,ids.length);m.results=ids.map(teamId=>m.results.find(r=>r.teamId===teamId)??{teamId,rank:null,eliminations:null,bonus:0});m.playerResults=m.playerResults?.filter(p=>ids.includes(p.teamId));})}/>
        <p className={s.fullField}>{match.expectedTeams} teams per match, from stage setup. Date: {match.date.split("-").reverse().join("-")}.</p>
      </div>:<><label className={s.check}><input type="checkbox" checked={match.status==="completed"} onChange={e=>update("status",e.target.checked?"completed":"upcoming")}/>Completed match</label><StudioMatchEditor document={working} match={match} edit={edit}/></>}
    </div>
    <footer className={s.creationFooter}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" className={s.primary} onClick={apply}>{existing?"Apply changes":"Add match"}</button></footer>
  </div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
