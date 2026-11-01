"use client";

import {MinusIcon,PlusIcon,ArrowUpIcon,ArrowDownIcon,ArrowLeftIcon,ArrowRightIcon,CrosshairIcon} from "@phosphor-icons/react";
import type {ImageFraming} from "@/lib/admin/article-editor-model";
import {AdminButton} from "../admin-ui";
import s from "./editor.module.css";

export function FramingControls({value,onChange,disabled,label}:{value:ImageFraming;onChange:(value:ImageFraming)=>void;disabled:boolean;label:string}){
  function move(x:number,y:number){onChange({...value,x:Math.max(0,Math.min(100,value.x+x)),y:Math.max(0,Math.min(100,value.y+y))});}
  return <div className={s.frameControls}>
    <div className={s.zoomControl}><strong>Zoom</strong><div><AdminButton variant="secondary" icon={MinusIcon} aria-label={`Zoom ${label} out`} disabled={disabled||value.zoom<=1} onClick={()=>onChange({...value,zoom:Math.max(1,Math.round((value.zoom-.05)*100)/100)})}/><output aria-live="polite">{Math.round(value.zoom*100)}%</output><AdminButton variant="secondary" icon={PlusIcon} aria-label={`Zoom ${label} in`} disabled={disabled||value.zoom>=3} onClick={()=>onChange({...value,zoom:Math.min(3,Math.round((value.zoom+.05)*100)/100)})}/></div></div>
    <div className={s.positionControl}><strong>Position</strong><div><AdminButton variant="secondary" icon={ArrowUpIcon} aria-label={`Move ${label} image up`} disabled={disabled} onClick={()=>move(0,5)}/><span><AdminButton variant="secondary" icon={ArrowLeftIcon} aria-label={`Move ${label} image left`} disabled={disabled} onClick={()=>move(5,0)}/><AdminButton variant="ghost" icon={CrosshairIcon} aria-label={`Center ${label} image`} disabled={disabled} onClick={()=>onChange({...value,x:50,y:50})}/><AdminButton variant="secondary" icon={ArrowRightIcon} aria-label={`Move ${label} image right`} disabled={disabled} onClick={()=>move(-5,0)}/></span><AdminButton variant="secondary" icon={ArrowDownIcon} aria-label={`Move ${label} image down`} disabled={disabled} onClick={()=>move(0,-5)}/></div></div>
  </div>;
}
