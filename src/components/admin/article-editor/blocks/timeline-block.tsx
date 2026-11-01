"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {TimelineBlock} from "./block-types";
import b from "./blocks.module.css";

export function TimelineBlockEditor({block,onChange}:{block:TimelineBlock;onChange:(block:TimelineBlock)=>void}){
  function patch(index:number,fields:Partial<TimelineBlock["items"][number]>){
    onChange({...block,items:block.items.map((item,itemIndex)=>itemIndex===index?{...item,...fields}:item)});
  }
  function move(index:number,direction:number){
    const next=index+direction;
    if(next<0||next>=block.items.length)return;
    const items=[...block.items];
    [items[index],items[next]]=[items[next],items[index]];
    onChange({...block,items});
  }
  return <div className={b.blockFields}>
    <AdminField label="Timeline title (optional)"><input value={block.title} maxLength={200} placeholder="How the story unfolded" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Events</strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.timelineItems} onClick={()=>onChange({...block,items:[...block.items,{label:"",title:"",text:""}]})}>Add event</AdminButton></div>
    <div className={b.repeatableList}>{block.items.map((item,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Event {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move event ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.items.length-1} aria-label={`Move event ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.items.length<=1} aria-label={`Remove event ${index+1}`} onClick={()=>onChange({...block,items:block.items.filter((_,itemIndex)=>itemIndex!==index)})}/>
      </div>
      <div className={b.twoColumns}>
        <AdminField label="Date or label"><input value={item.label} maxLength={40} placeholder="12 Oct 2026" onChange={event=>patch(index,{label:event.target.value})}/></AdminField>
        <AdminField label="Title"><input value={item.title} maxLength={200} placeholder="What happened" onChange={event=>patch(index,{title:event.target.value})}/></AdminField>
      </div>
      <AdminField label="Details (optional)"><textarea rows={2} value={item.text} maxLength={1000} placeholder="One or two sentences of context" onChange={event=>patch(index,{text:event.target.value})}/></AdminField>
    </fieldset>)}</div>
  </div>;
}
