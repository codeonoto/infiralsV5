"use client";
import { useState } from "react";
import { StudioDialog } from "./studio-dialog";
import { PlusIcon,PencilSimpleIcon,TrashIcon } from "@phosphor-icons/react";
import type { EventBadge } from "@/lib/esports/event-badge";
import { eventBadgeStyle,eventBadgeColors,validateCustomEventTags } from "@/lib/esports/event-badge";
import { notify } from "@/components/ui/site-toaster";
import { EsportsSelect } from "../esports-select";
import { EventStatusBadge } from "../event-status-badge";
import s from "./studio.module.css";
export function StudioEventTags({status,onStatusChange,tags=[],onChange}:{status:string;onStatusChange:(value:string)=>void;tags?:EventBadge[];onChange:(tags:EventBadge[])=>void}){
  const [editing,setEditing]=useState<number|null>(null),[name,setName]=useState(""),[color,setColor]=useState("#215da2");
  function start(index:number){setEditing(index);setName(tags[index]?.label??"");setColor(tags[index]?.color??"#215da2");}
  function apply(){
    const next=tags.map(tag=>({...tag})),tag={label:name.trim(),color};
    if(editing===null)return;if(editing<next.length)next[editing]=tag;else next.push(tag);
    const errors=validateCustomEventTags(next);if(errors.length){notify.error(errors[0]);return;}onChange(next);setEditing(null);
  }
  return <div className={s.customTagsEditor}>
    <div className={s.tagControls}><EsportsSelect label="Status" value={status} onValueChange={onStatusChange} options={["upcoming","ongoing","completed"].map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}))}/><button type="button" disabled={tags.length>=5} onClick={()=>start(tags.length)}><PlusIcon size={17} aria-hidden="true"/>Add tag</button></div>
    <div className={s.identityTags}><EventStatusBadge status={status}/>{tags.map((tag,i)=><span className={s.editableTag} key={i} style={eventBadgeStyle(tag)}><span>{tag.label}</span><button type="button" aria-label={"Edit tag "+tag.label} onClick={()=>start(i)}><PencilSimpleIcon size={13}/></button><button type="button" aria-label={"Remove tag "+tag.label} onClick={()=>{onChange(tags.filter((_,j)=>j!==i));setEditing(null);}}><TrashIcon size={13}/></button></span>)}</div>
    {editing!==null&&<StudioDialog title={editing<tags.length?"Edit tag":"Add tag"} container={typeof document!=="undefined"?document.querySelector<HTMLElement>("[data-studio-body]"):null} onClose={()=>setEditing(null)} onApply={apply} applyLabel="Apply tag"><div className={s.fields}><label>Tag name<input autoFocus maxLength={40} value={name} onChange={e=>setName(e.target.value)}/></label><label>Tag color<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label></div><div className={s.badgeColors}>{eventBadgeColors.map(value=><button type="button" key={value} aria-label={"Use tag color "+value} aria-pressed={color===value} style={{backgroundColor:value}} onClick={()=>setColor(value)}/>)}</div></StudioDialog>}
  </div>;
}
