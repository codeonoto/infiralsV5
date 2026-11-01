"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {FactsBlock} from "./block-types";
import b from "./blocks.module.css";

export function FactsBlockEditor({block,onChange}:{block:FactsBlock;onChange:(block:FactsBlock)=>void}){
  function patch(index:number,key:"label"|"value",next:string){onChange({...block,items:block.items.map((item,itemIndex)=>itemIndex===index?{...item,[key]:next}:item)});}
  function move(index:number,direction:number){
    const next=index+direction;if(next<0||next>=block.items.length)return;
    const items=[...block.items];[items[index],items[next]]=[items[next],items[index]];onChange({...block,items});
  }
  return <div className={b.blockFields}>
    <AdminField label="Card title (optional)"><input value={block.title} maxLength={blockLimits.countdownTitle} placeholder="Quick facts" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Facts <span className={b.hint}>{block.items.length}/{blockLimits.factsItems}</span></strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.factsItems} onClick={()=>onChange({...block,items:[...block.items,{label:"",value:""}]})}>Add fact</AdminButton></div>
    <div className={b.repeatableList}>{block.items.map((item,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Fact {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move fact ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.items.length-1} aria-label={`Move fact ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.items.length<=1} aria-label={`Remove fact ${index+1}`} onClick={()=>onChange({...block,items:block.items.filter((_,itemIndex)=>itemIndex!==index)})}/>
      </div>
      <div className={b.twoColumns}>
        <AdminField label="Label"><input value={item.label} maxLength={blockLimits.factLabel} placeholder="Event" onChange={event=>patch(index,"label",event.target.value)}/></AdminField>
        <AdminField label="Value"><input value={item.value} maxLength={blockLimits.factValue} placeholder="BMIC 2026 - Mumbai" onChange={event=>patch(index,"value",event.target.value)}/></AdminField>
      </div>
    </fieldset>)}</div>
    <p className={b.hint}>Facts render as a compact label/value card, useful for event, venue, prize pool and format details near the top of an article.</p>
  </div>;
}

