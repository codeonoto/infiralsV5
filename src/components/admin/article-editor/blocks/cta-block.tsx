"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits,type CtaVariant} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import {AdminSelect} from "../../admin-controls";
import type {CtaBlock} from "./block-types";
import b from "./blocks.module.css";

export function CtaBlockEditor({block,onChange}:{block:CtaBlock;onChange:(block:CtaBlock)=>void}){
  function patch(index:number,fields:Partial<CtaBlock["links"][number]>){
    onChange({...block,links:block.links.map((link,linkIndex)=>linkIndex===index?{...link,...fields}:link)});
  }
  function move(index:number,direction:number){
    const next=index+direction;
    if(next<0||next>=block.links.length)return;
    const links=[...block.links];
    [links[index],links[next]]=[links[next],links[index]];
    onChange({...block,links});
  }
  return <div className={b.blockFields}>
    <AdminField label="Call-to-action title (optional)"><input value={block.title} maxLength={200} placeholder="Keep reading" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Buttons</strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.links.length>=blockLimits.ctaLinks} onClick={()=>onChange({...block,links:[...block.links,{label:"",href:"",variant:"primary"}]})}>Add button</AdminButton></div>
    <div className={b.repeatableList}>{block.links.map((link,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Button {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move button ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.links.length-1} aria-label={`Move button ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.links.length<=1} aria-label={`Remove button ${index+1}`} onClick={()=>onChange({...block,links:block.links.filter((_,linkIndex)=>linkIndex!==index)})}/>
      </div>
      <div className={b.threeColumns}>
        <AdminField label="Label"><input value={link.label} maxLength={120} placeholder="Read the guide" onChange={event=>patch(index,{label:event.target.value})}/></AdminField>
        <AdminField label="Link"><input type="url" value={link.href} placeholder="https://… or /guides/…" onChange={event=>patch(index,{href:event.target.value})}/></AdminField>
        <AdminSelect label="Style" value={link.variant} options={[{value:"primary",label:"Primary"},{value:"secondary",label:"Secondary"}]} onChange={variant=>patch(index,{variant:variant as CtaVariant})}/>
      </div>
    </fieldset>)}</div>
    <p className={b.hint}>Links can point to a site path or a complete http(s) URL. Site links open in the same tab; external links open in a new tab.</p>
  </div>;
}
