"use client";

import {AdminDatePicker,AdminTimePicker,AdminCheckbox} from "../admin-controls";
import {AdminButton} from "../admin-ui";
import {PlusIcon,XIcon} from "@phosphor-icons/react";
import {istInput,type EditorArticle} from "@/lib/admin/article-editor-model";
import s from "./editor.module.css";

function calendarDate(value:string){
  const [year,month,day]=value.split("-").map(Number);
  return year&&month&&day?new Date(year,month-1,day,12):undefined;
}
function dateInput(value:Date|undefined){
  return value?`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`:"";
}

export function ArticleSchedule({article,onChange}:{article:EditorArticle;onChange:(fields:Partial<EditorArticle>)=>void}){
  const {publishedAt,coverageDate,kind,showPublishedTime=false}=article;
  const [date,time="00:00"]=publishedAt.split("T");
  const follows=article.coverageFollowsPublish??(!coverageDate||coverageDate===date);
  return <div className={s.stack}>
    <div className={s.scheduleFields} data-time={showPublishedTime}>
      <AdminDatePicker label="Publish date" value={calendarDate(date)} onChange={value=>{if(value)onChange({publishedAt:`${dateInput(value)}T${time}`});}}/>
      {showPublishedTime?<div className={s.optionalTime}><AdminTimePicker label="Time (IST)" value={time} minuteStep={1} onChange={value=>onChange({publishedAt:`${date||istInput(new Date().toISOString()).slice(0,10)}T${value}`})}/><AdminButton variant="ghost" icon={XIcon} aria-label="Remove time" onClick={()=>onChange({showPublishedTime:false})}/></div>:<AdminButton variant="secondary" icon={PlusIcon} onClick={()=>onChange({showPublishedTime:true})}>Add time</AdminButton>}
    </div>
    
    {kind==="news"&&<div className={s.coverageDate}><AdminCheckbox label="Use publish date for coverage" checked={follows} onChange={value=>onChange({coverageFollowsPublish:value===true})}/><AdminDatePicker label="Coverage date" value={calendarDate(follows?date:coverageDate||date)} disabled={follows} onChange={value=>{if(value)onChange({coverageDate:dateInput(value),coverageFollowsPublish:false});}}/></div>}
    
  </div>;
}
