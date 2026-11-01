"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {ChecklistBlock} from "./block-types";
import b from "./blocks.module.css";

export function ChecklistBlockEditor({block,onChange}:{block:ChecklistBlock;onChange:(block:ChecklistBlock)=>void}){
  function patch(index:number,value:string){
    onChange({...block,items:block.items.map((item,itemIndex)=>itemIndex===index?value:item)});
  }
  function move(index:number,direction:number){
    const next=index+direction;
    if(next<0||next>=block.items.length)return;
    const items=[...block.items];
    [items[index],items[next]]=[items[next],items[index]];
    onChange({...block,items});
  }
  return <div className={b.blockFields}>
    <AdminField label="Checklist title (optional)"><input value={block.title} maxLength={200} placeholder="Key points" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Points <span className={b.hint}>{block.items.length}/{blockLimits.checklistItems}</span></strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.checklistItems} onClick={()=>onChange({...block,items:[...block.items,""]})}>Add point</AdminButton></div>
    <div className={b.repeatableList}>{block.items.map((item,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Point {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move point ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.items.length-1} aria-label={`Move point ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.items.length<=1} aria-label={`Remove point ${index+1}`} onClick={()=>onChange({...block,items:block.items.filter((_,itemIndex)=>itemIndex!==index)})}/>
      </div>
      <AdminField label="Point"><input value={item} maxLength={blockLimits.checklistItem} placeholder="One short key point" onChange={event=>patch(index,event.target.value)}/></AdminField>
    </fieldset>)}</div>
    <p className={b.hint}>Points render as an accent-tinted check list with two columns on desktop. Every point must be filled in before publishing.</p>
  </div>;
}
