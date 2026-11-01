"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {FaqBlock} from "./block-types";
import b from "./blocks.module.css";

export function FaqBlockEditor({block,onChange}:{block:FaqBlock;onChange:(block:FaqBlock)=>void}){
  function patch(index:number,fields:Partial<FaqBlock["items"][number]>){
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
    <AdminField label="FAQ title (optional)"><input value={block.title} maxLength={200} placeholder="Questions and answers" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Questions <span className={b.hint}>{block.items.length}/{blockLimits.faqItems}</span></strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.faqItems} onClick={()=>onChange({...block,items:[...block.items,{question:"",answer:""}]})}>Add question</AdminButton></div>
    <div className={b.repeatableList}>{block.items.map((item,index)=><fieldset key={index} className={b.repeatableCard}>
      <legend>Question {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move question ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.items.length-1} aria-label={`Move question ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.items.length<=1} aria-label={`Remove question ${index+1}`} onClick={()=>onChange({...block,items:block.items.filter((_,itemIndex)=>itemIndex!==index)})}/>
      </div>
      <AdminField label="Question"><input value={item.question} maxLength={blockLimits.faqQuestion} placeholder="What do readers ask?" onChange={event=>patch(index,{question:event.target.value})}/></AdminField>
      <AdminField label="Answer"><textarea rows={3} value={item.answer} maxLength={blockLimits.faqAnswer} placeholder="Answer in one or two short paragraphs" onChange={event=>patch(index,{answer:event.target.value})}/></AdminField>
    </fieldset>)}</div>
    <p className={b.hint}>Answers render as an accessible accordion on the article page. Every question and answer must be complete before publishing.</p>
  </div>;
}
