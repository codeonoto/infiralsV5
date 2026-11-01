"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {StatsBlock} from "./block-types";
import b from "./blocks.module.css";

export function StatsBlockEditor({block,onChange}:{block:StatsBlock;onChange:(block:StatsBlock)=>void}){
  function patch(index:number,fields:Partial<StatsBlock["items"][number]>){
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
    <AdminField label="Stats title (optional)"><input value={block.title} maxLength={200} placeholder="What do these figures cover?" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Figures</strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.statsItems} onClick={()=>onChange({...block,items:[...block.items,{label:"",value:"",note:""}]})}>Add figure</AdminButton></div>
    <div className={b.repeatableList}>{block.items.map((item,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Figure {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move figure ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.items.length-1} aria-label={`Move figure ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.items.length<=1} aria-label={`Remove figure ${index+1}`} onClick={()=>onChange({...block,items:block.items.filter((_,itemIndex)=>itemIndex!==index)})}/>
      </div>
      <div className={b.threeColumns}>
        <AdminField label="Label"><input value={item.label} maxLength={120} placeholder="Players" onChange={event=>patch(index,{label:event.target.value})}/></AdminField>
        <AdminField label="Value"><input value={item.value} maxLength={120} placeholder="32" onChange={event=>patch(index,{value:event.target.value})}/></AdminField>
        <AdminField label="Note (optional)"><input value={item.note} maxLength={300} placeholder="Across two events" onChange={event=>patch(index,{note:event.target.value})}/></AdminField>
      </div>
    </fieldset>)}</div>
  </div>;
}
