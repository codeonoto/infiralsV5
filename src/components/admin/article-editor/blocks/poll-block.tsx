"use client";

import {ArrowDownIcon,ArrowUpIcon,PlusIcon,ThumbsUpIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits,istInput} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import {AdminDatePicker,AdminSwitch,AdminTimePicker} from "../../admin-controls";
import type {PollBlock} from "./block-types";
import b from "./blocks.module.css";

function calendarDate(value:string){
  const [year,month,day]=value.split("-").map(Number);
  return year&&month&&day?new Date(year,month-1,day,12):undefined;
}
function dateInput(value:Date|undefined){
  return value?`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`:"";
}
function defaultExpiry(){
  return `${istInput(new Date(Date.now()+7*86400000).toISOString()).slice(0,10)}T23:59`;
}

export function PollBlockEditor({block,onChange}:{block:PollBlock;onChange:(block:PollBlock)=>void}){
  function patch(index:number,label:string){onChange({...block,options:block.options.map((option,optionIndex)=>optionIndex===index?{...option,label}:option)});}
  function move(index:number,direction:number){
    const next=index+direction;if(next<0||next>=block.options.length)return;
    const options=[...block.options];[options[index],options[next]]=[options[next],options[index]];onChange({...block,options});
  }
  const expiresEnabled=block.expiresEnabled===true;
  const [date,time="23:59"]=(block.expiresAt??"").split("T");
  return <div className={b.blockFields}>
    <AdminField label="Eyebrow (optional)"><input value={block.title} maxLength={blockLimits.pollTitle} placeholder="Reader poll" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <AdminField label="Question"><textarea rows={2} value={block.question} maxLength={blockLimits.pollQuestion} placeholder="Which map should the next guide cover?" onChange={event=>onChange({...block,question:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Options <span className={b.hint}>{block.options.length}/{blockLimits.pollOptions}</span></strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.options.length>=blockLimits.pollOptions} onClick={()=>onChange({...block,options:[...block.options,{id:crypto.randomUUID(),label:""}]})}>Add option</AdminButton></div>
    <div className={b.repeatableList}>{block.options.map((option,index)=><fieldset key={option.id} className={b.repeatableCard}>
      <legend>Option {index+1}</legend>
      <div className={b.repeatableActions}>
        <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move option ${index+1} up`} onClick={()=>move(index,-1)}/>
        <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===block.options.length-1} aria-label={`Move option ${index+1} down`} onClick={()=>move(index,1)}/>
        <AdminButton variant="ghost" icon={TrashIcon} disabled={block.options.length<=2} aria-label={`Remove option ${index+1}`} onClick={()=>onChange({...block,options:block.options.filter((_,optionIndex)=>optionIndex!==index)})}/>
      </div>
      <AdminField label="Option label"><input value={option.label} maxLength={blockLimits.pollOption} placeholder="Erangel" onChange={event=>patch(index,event.target.value)}/></AdminField>
    </fieldset>)}</div>
    <div className={b.pollExpiry}>
      <div><strong>Poll expiry</strong><p>Close voting automatically. After this time readers still see the final results and percentages.</p></div>
      <AdminSwitch label="Close poll automatically" checked={expiresEnabled} onChange={value=>onChange({...block,expiresEnabled:value,expiresAt:block.expiresAt||(value?defaultExpiry():"")})}/>
      {expiresEnabled?<>
        <div className={b.twoColumns}>
          <AdminDatePicker label="Expiry date (IST)" value={calendarDate(date)} onChange={value=>{if(value)onChange({...block,expiresAt:`${dateInput(value)}T${time||"23:59"}`});}}/>
          <AdminTimePicker label="Expiry time (IST)" value={time||"23:59"} minuteStep={1} onChange={value=>{if(date)onChange({...block,expiresAt:`${date}T${value}`});}}/>
        </div>
      </>:<p className={b.hint}>Voting stays open until you close it, or turn this on to set an automatic end.</p>}
    </div>
    <p className={b.hint}><ThumbsUpIcon size={15} aria-hidden="true"/> Votes are stored server-side and one reader can vote once per poll. Results and percentages appear after voting or when the poll closes.</p>
  </div>;
}
