"use client";

import {type ButtonHTMLAttributes,type CSSProperties,type ReactNode} from "react";
import type {Icon} from "@phosphor-icons/react";
import s from "./admin-ui.module.css";
import {AdminRankChart} from "./admin-charts";
export {AdminLineChart,AdminDistribution,AdminRequestsChart,AdminSparkline,AdminTrendBadge} from "./admin-charts";

export type AdminTone="accent"|"success"|"warning"|"danger"|"info"|"neutral";
export function AdminPanel({title,icon:Icon,action,detail,children,className="",wide=false}:{title:string;icon?:Icon;action?:ReactNode;detail?:ReactNode;children:ReactNode;className?:string;wide?:boolean}){
  return <section className={`${s.panel} ${wide?s.wide:""} ${className}`}><header className={s.panelHeader}><h2>{Icon&&<span className={s.iconTile}><Icon size={20} aria-hidden="true"/></span>}{title}</h2>{(action??detail)&&<div className={s.panelAction}>{action??detail}</div>}</header>{children}</section>;
}
export function AdminBadge({children,tone="neutral",dot=false,pulse=false}:{children:ReactNode;tone?:AdminTone;dot?:boolean;pulse?:boolean}){
  return <span className={s.badge} data-tone={tone} data-pulse={pulse||undefined}>{dot&&<i aria-hidden="true"/>}{children}</span>;
}
export function AdminButton({variant="primary",icon:Icon,children,className="",...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:"primary"|"secondary"|"ghost";icon?:Icon}){
  return <button type="button" {...props} className={`${s.button} ${className}`} data-variant={variant}>{Icon&&<Icon size={16} aria-hidden="true"/>}{children}</button>;
}
export function AdminMetric({label,value,change,detail,icon:Icon,tone="accent",footer}:{label:string;value:ReactNode;change?:ReactNode;detail?:ReactNode;icon?:Icon;tone?:AdminTone;footer?:ReactNode}){
  return <div className={s.metric} data-tone={tone}><div className={s.metricTop}><span>{label}</span>{Icon&&<span className={s.iconTile} data-tone={tone}><Icon size={19} aria-hidden="true"/></span>}</div><div className={s.metricValue}><strong>{value}</strong>{change}</div>{detail&&<small>{detail}</small>}{footer&&<div className={s.metricFooter}>{footer}</div>}</div>;
}
export function AdminProgress({value,label,tone="accent"}:{value:number;label:string;tone?:AdminTone}){
  const bounded=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
  return <div className={s.progress} role="progressbar" aria-label={label} aria-valuenow={Math.round(bounded)} aria-valuemin={0} aria-valuemax={100} data-tone={tone}><span style={{width:`${bounded}%`}}/></div>;
}
export function AdminBars({rows}:{rows:{label:string;value:number}[]}){return <AdminRankChart rows={rows}/>;}
export function AdminRing({value,label,detail,tone="accent"}:{value:number;label:string;detail?:string;tone?:AdminTone}){
  const bounded=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
  return <div className={s.ring} data-tone={tone}><svg viewBox="0 0 160 160" role="img" aria-label={`${label}: ${bounded.toFixed(1)}%`}><circle className={s.ringTrack} cx="80" cy="80" r="64"/><circle className={s.ringArc} cx="80" cy="80" r="64" pathLength="100" strokeDasharray={`${bounded} 100`}/></svg><div><strong>{bounded.toFixed(0)}%</strong><span>{label}</span>{detail&&<small>{detail}</small>}</div></div>;
}
export function AdminEmpty({title,detail,icon:Icon}:{title:string;detail?:string;icon?:Icon}){
  return <div className={s.empty}>{Icon&&<Icon size={26} aria-hidden="true"/>}<h3>{title}</h3>{detail&&<p>{detail}</p>}</div>;
}
export function AdminField({label,children}:{label:string;children:ReactNode}){return <label className={s.field}><span>{label}</span>{children}</label>;}
export function AdminSurface({children,tone="neutral",className="",style}:{children:ReactNode;tone?:AdminTone;className?:string;style?:CSSProperties}){return <div className={`${s.surface} ${className}`} data-tone={tone} style={style}>{children}</div>;}
