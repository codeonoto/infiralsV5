"use client";

import {TimerIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminDatePicker,AdminTimePicker} from "../../admin-controls";
import {AdminField} from "../../admin-ui";
import type {CountdownBlock} from "./block-types";
import b from "./blocks.module.css";

function calendarDate(value:string){
  const [year,month,day]=value.split("-").map(Number);
  return year&&month&&day?new Date(year,month-1,day,12):undefined;
}
function dateInput(value:Date|undefined){
  return value?`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`:"";
}

export function CountdownBlockEditor({block,onChange}:{block:CountdownBlock;onChange:(block:CountdownBlock)=>void}){
  const [date,time="00:00"]=block.target.split("T");
  return <div className={b.blockFields}>
    <AdminField label="Heading (optional)"><input value={block.title} maxLength={blockLimits.countdownTitle} placeholder="The event starts in" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.twoColumns}>
      <AdminDatePicker label="Target date (IST)" value={calendarDate(date)} onChange={value=>{if(value)onChange({...block,target:`${dateInput(value)}T${time||"00:00"}`});}}/>
      <AdminTimePicker label="Target time (IST)" value={time||"00:00"} minuteStep={1} onChange={value=>{if(date)onChange({...block,target:`${date}T${value}`});}}/>
    </div>
    <small className={b.hint}>Live countdown updates every second on the public article. Choose the date first, then the time.</small>
    <AdminField label="Note (optional)"><input value={block.note} maxLength={blockLimits.countdownNote} placeholder="Doors open 30 minutes earlier." onChange={event=>onChange({...block,note:event.target.value})}/></AdminField>
    <AdminField label="Text after the countdown ends"><input value={block.endedText} maxLength={blockLimits.countdownEnded} placeholder="The event has started." onChange={event=>onChange({...block,endedText:event.target.value})}/></AdminField>
    <p className={b.hint}><TimerIcon size={15} aria-hidden="true"/> The server renders the target date for SEO; the ticking clock hydrates in the reader&apos;s browser.</p>
  </div>;
}
