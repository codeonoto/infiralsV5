/* eslint-disable @next/next/no-img-element -- Team logos are studio media paths, not route-static images. */
"use client";

import {useState} from "react";
import {PlusIcon,TrashIcon,UsersThreeIcon,WarningCircleIcon} from "@phosphor-icons/react";
import {blockLimits,teamLayouts,type EditorTeamItem,type TeamLayout} from "@/lib/admin/article-editor-model";
import {AdminBadge,AdminButton,AdminField} from "../../admin-ui";
import {AdminSelect,AdminSwitch} from "../../admin-controls";
import type {TeamsBlock} from "./block-types";
import b from "./blocks.module.css";

type DirectoryPlayer={name?:string;role?:string;isIgl?:boolean};
type DirectoryTeam={id:string;name:string;code?:string;game?:string;eventId?:string;eventName?:string;logoSrc?:string;logoBackground?:string;players?:DirectoryPlayer[]};
type DirectoryState={status:"idle"|"loading"|"ready"|"error";teams:DirectoryTeam[];error:string};

function directoryTeam(value:unknown):DirectoryTeam|null{
  if(!value||typeof value!=="object")return null;
  const row=value as Record<string,unknown>;
  if(typeof row.id!=="string"||!row.id||typeof row.name!=="string"||!row.name)return null;
  return {
    id:row.id,name:row.name,
    code:typeof row.code==="string"?row.code:undefined,
    game:typeof row.game==="string"?row.game:undefined,
    eventId:typeof row.eventId==="string"?row.eventId:undefined,
    eventName:typeof row.eventName==="string"?row.eventName:undefined,
    logoSrc:typeof row.logoSrc==="string"?row.logoSrc:undefined,
    logoBackground:typeof row.logoBackground==="string"?row.logoBackground:undefined,
    players:Array.isArray(row.players)?row.players.filter((player):player is DirectoryPlayer=>!!player&&typeof player==="object"):undefined,
  };
}

function teamItem(team:DirectoryTeam):EditorTeamItem{
  return {
    id:team.id,name:team.name,code:team.code??"",logo:team.logoSrc??"",href:"",
    players:(team.players??[]).flatMap(player=>typeof player.name==="string"&&player.name.trim()?[player.isIgl?`${player.name.trim()} (IGL)`:player.name.trim()]:[]).slice(0,blockLimits.teamPlayers),
  };
}

export function TeamsBlockEditor({block,onChange}:{block:TeamsBlock;onChange:(block:TeamsBlock)=>void}){
  const [directory,setDirectory]=useState<DirectoryState>({status:"idle",teams:[],error:""});
  const [picking,setPicking]=useState(false),[query,setQuery]=useState(""),[selectedIds,setSelectedIds]=useState<string[]>([]),[error,setError]=useState("");
  const selected=new Set(block.items.map(item=>item.id));

  async function loadTeams(){
    if(directory.status==="loading"||directory.status==="ready")return;
    setDirectory(current=>({...current,status:"loading"}));
    try{
      const response=await fetch("/api/admin/articles/teams",{cache:"no-store"});
      const body=await response.json().catch(()=>null) as {teams?:unknown;error?:unknown}|null;
      if(!response.ok)throw Error(typeof body?.error==="string"?body.error:"The esports team directory could not be loaded.");
      const teams=Array.isArray(body?.teams)?body.teams.map(directoryTeam).filter((team):team is DirectoryTeam=>team!==null):[];
      setDirectory({status:"ready",teams,error:""});
    }catch(fetchError){setDirectory({status:"error",teams:[],error:fetchError instanceof Error?fetchError.message:"The esports team directory could not be loaded."});}
  }

  function openPicker(){setPicking(true);setQuery("");setSelectedIds([]);setError("");void loadTeams();}

  function addTeams(){
    const teams=directory.teams.filter(team=>selectedIds.includes(team.id)).map(teamItem);
    const room=blockLimits.teamItems-block.items.length;
    if(teams.length>room){setError(`You can add ${Math.max(0,room)} more team${room===1?"":"s"}.`);return;}
    onChange({...block,items:[...block.items,...teams.filter(team=>!selected.has(team.id))]});
    setPicking(false);setSelectedIds([]);
  }

  function patchTeam(id:string,fields:Partial<EditorTeamItem>){onChange({...block,items:block.items.map(item=>item.id===id?{...item,...fields}:item)});}
  const matches=directory.teams.filter(team=>!selected.has(team.id)&&`${team.name} ${team.code??""} ${team.eventName??""} ${team.game??""}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className={b.blockFields}>
    <div className={b.twoColumns}>
      <AdminField label="Teams title (optional)"><input value={block.title} maxLength={200} placeholder="Who took part" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
      <AdminSelect label="Team layout" value={block.layout} options={Object.entries(teamLayouts).map(([value,label])=>({value,label}))} onChange={value=>onChange({...block,layout:value as TeamLayout})}/>
    </div>
    <AdminSwitch label="Show each team's roster" checked={block.showPlayers} onChange={showPlayers=>onChange({...block,showPlayers})}/>
    <div className={b.repeatableHeader}><strong>Teams</strong>{!picking&&<AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.teamItems} onClick={openPicker}>Add teams</AdminButton>}</div>
    {block.items.length?<div className={b.teamList}>{block.items.map((item,index)=><div className={b.teamCard} key={item.id}>
      <span className={b.teamLogo} data-empty={!item.logo}>{item.logo?<img src={item.logo} alt="" loading="lazy"/>:<UsersThreeIcon size={22} aria-hidden="true"/>}</span>
      <span className={b.teamIdentity}><strong>{item.name}</strong><small>{item.code||"No code"}{item.players.length?` · ${item.players.length} players`:""}</small></span>
      <AdminField label={`Team ${index+1} link (optional)`}><input value={item.href} placeholder="/esports/… or https://…" onChange={event=>patchTeam(item.id,{href:event.target.value})}/></AdminField>
      <AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove ${item.name}`} onClick={()=>onChange({...block,items:block.items.filter(row=>row.id!==item.id)})}/>
    </div>)}</div>:<p className={b.hint}>Add teams from the esports studio data. Team names, codes and rosters come from the events you already publish.</p>}
    {picking&&<div className={b.teamPicker}>
      <header><strong>Add teams</strong><AdminBadge>{selectedIds.length} selected</AdminBadge></header>
      <label className={b.mediaSearch}><input type="search" aria-label="Search teams" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search teams, codes or events…"/></label>
      {directory.status==="loading"&&<p className={b.hint} role="status">Loading teams…</p>}
      {directory.status==="error"&&<p className={b.error} role="status"><WarningCircleIcon size={15} aria-hidden="true"/> {directory.error}</p>}
      {directory.status==="ready"&&!matches.length&&<p className={b.hint}>No teams match this search. Teams come from published esports studio data.</p>}
      {directory.status==="ready"&&<div className={b.teamChoices}>{matches.map(team=><label key={team.id} className={b.teamChoice} data-selected={selectedIds.includes(team.id)}><input type="checkbox" checked={selectedIds.includes(team.id)} onChange={event=>setSelectedIds(current=>event.target.checked?[...current,team.id]:current.filter(id=>id!==team.id))}/><span className={b.teamLogo} data-empty={!team.logoSrc}>{team.logoSrc?<img src={team.logoSrc} alt="" loading="lazy"/>:<UsersThreeIcon size={20} aria-hidden="true"/>}</span><span><strong>{team.name}</strong><small>{team.code??"No code"}{team.eventName?` · ${team.eventName}`:""}{team.players?.length?` · ${team.players.length} players`:""}</small></span></label>)}</div>}
      {error&&<p className={b.error} role="alert">{error}</p>}
      <div className={b.inlineActions}><AdminButton variant="ghost" onClick={()=>setPicking(false)}>Cancel</AdminButton><AdminButton icon={PlusIcon} disabled={!selectedIds.length} onClick={addTeams}>Add {selectedIds.length||""} team{selectedIds.length===1?"":"s"}</AdminButton></div>
    </div>}
    <p className={b.hint}>Team logos are copied into durable article media when the article is saved. Player lists come from the saved esports roster.</p>
  </div>;
}
