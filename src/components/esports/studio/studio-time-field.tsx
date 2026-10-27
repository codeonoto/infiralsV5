"use client";
import { useState } from "react";
import { Popover } from "radix-ui";
import { ClockIcon } from "@phosphor-icons/react";
import { EsportsSelect } from "../esports-select";
import s from "./studio.module.css";

export function StudioTimeField({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const [container,setContainer]=useState<HTMLDivElement|null>(null),[open,setOpen]=useState(false);
 const [hour,minute]=/^\d{2}:\d{2}$/.test(value)?value.split(":"):["00","00"];
 return <div ref={setContainer} className={s.dateField}><span>News time (IST)</span><Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger asChild><button type="button" className={s.timeTrigger} aria-label="Choose news time"><span>{hour}:{minute}</span><ClockIcon size={19} aria-hidden="true"/></button></Popover.Trigger><Popover.Portal container={(container?.closest('[role="dialog"]')??container?.closest('[data-studio-body]')) as HTMLElement|null}><Popover.Content className={[s.calendar,s.timePicker].join(" ")} sideOffset={7} collisionPadding={12} aria-label="News time picker"><header><h3>News time</h3><span>24-hour · IST</span></header><div className={s.timeColumns}><EsportsSelect label="Hour" value={hour} options={Array.from({length:24},(_,index)=>({value:String(index).padStart(2,"0"),label:String(index).padStart(2,"0")}))} onValueChange={next=>onChange(next+":"+minute)}/><EsportsSelect label="Minute" value={minute} options={Array.from({length:60},(_,index)=>({value:String(index).padStart(2,"0"),label:String(index).padStart(2,"0")}))} onValueChange={next=>onChange(hour+":"+next)}/></div><button type="button" onClick={()=>setOpen(false)}>Done</button></Popover.Content></Popover.Portal></Popover.Root></div>;
}
