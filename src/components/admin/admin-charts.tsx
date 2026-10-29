"use client";

// Adapted from BoardUI's free Revenue/Orders chart cards.

// Sources: boardui.com/components/revenue-chart-card and /orders-chart-card.

// Shared Recharts frame, monotone area, active marker and tooltip; no demo data.

import {useId,useState} from "react";

import {TrendDownIcon,TrendUpIcon} from "@phosphor-icons/react";

import {Area,Bar,BarChart,CartesianGrid,Cell,ComposedChart,Line,Pie,PieChart,ResponsiveContainer,Scatter,ScatterChart,Tooltip,XAxis,YAxis} from "recharts";

import type {AdminTrend} from "@/lib/admin/trends";

import type {OperationsSnapshot,TrafficWindow} from "@/lib/admin/operations";

import s from "./admin-charts.module.css";

const colors=["#10ac81","#f59e0b","#f43f64","#4389d8","#8b6ad8","#eb8052"];

const compact=(value:number)=>new Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(value);

export function AdminScatterChart({rows,onSelect}:{rows:{id:string;label:string;views:number;helpful:number}[];onSelect:(id:string)=>void}){

  if(!rows.length)return <div className={s.empty}>Page views and feedback are not available together for these articles.</div>;

  return <div role="group" aria-label="Article page views versus helpful votes"><ResponsiveContainer width="100%" height={260} initialDimension={{width:500,height:260}}><ScatterChart accessibilityLayer margin={{top:15,right:18,bottom:26,left:0}}><CartesianGrid stroke="var(--admin-line)" strokeDasharray="3 5"/><XAxis dataKey="views" type="number" name="Page views" allowDecimals={false} tick={{fill:"var(--admin-muted)",fontSize:10}} label={{value:"Page views",position:"bottom",fill:"var(--admin-muted)",fontSize:11}}/><YAxis dataKey="helpful" type="number" name="Helpful votes" allowDecimals={false} width={35} tick={{fill:"var(--admin-muted)",fontSize:10}}/><Tooltip cursor={{stroke:"var(--admin-line)"}} content={({active,payload})=>active&&payload?.length?<div className={s.tooltip}><span>{payload[0].payload.label}</span><strong>{payload[0].payload.views} views · {payload[0].payload.helpful} helpful votes</strong></div>:null}/><Scatter name="Articles" data={rows} fill="var(--admin-chart-start)" fillOpacity={.8} isAnimationActive={false} onClick={point=>{if(typeof point.payload?.id==="string")onSelect(point.payload.id);}} cursor="pointer"/></ScatterChart></ResponsiveContainer><div className={`${s.comparisonLegend} ${s.scatterKeys}`}>{rows.map(row=><button key={row.id} onClick={()=>onSelect(row.id)} title={row.label}>{row.label.length>38?row.label.slice(0,37)+"…":row.label} · {row.views} / {row.helpful}</button>)}</div></div>;

}

export function AdminComparisonChart({rows,series,label}:{rows:({label:string}&Record<string,string|number>)[];series:{key:string;label:string}[];label:string}){

  const id=useId().replaceAll(":",""),[hidden,setHidden]=useState<string[]>([]);

  if(!rows.length)return <div className={s.empty}>No articles in this selection.</div>;

  return <div role="group" aria-label={`${label} by format`}><div className={s.comparisonLegend}>{series.map((item,index)=><button key={item.key} type="button" aria-pressed={!hidden.includes(item.key)} onClick={()=>setHidden(current=>current.includes(item.key)?current.filter(key=>key!==item.key):[...current,item.key])}><i style={{opacity:1-index*.25}}/>{item.label}</button>)}</div><ResponsiveContainer width="100%" height={Math.max(220,rows.length*52)} initialDimension={{width:500,height:260}}><BarChart data={rows} layout="vertical" margin={{left:0,right:18,top:10,bottom:8}} accessibilityLayer><defs>{series.map((item,index)=><linearGradient key={item.key} id={`${id}-${item.key}`} x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stopColor="var(--admin-chart-start,var(--admin-accent))" stopOpacity={1-index*.2}/><stop offset="100%" stopColor="var(--admin-chart-end,var(--admin-coral))" stopOpacity={1-index*.2}/></linearGradient>)}</defs><CartesianGrid horizontal={false} stroke="var(--admin-line)" strokeDasharray="3 5"/><XAxis type="number" allowDecimals={false} tick={{fill:"var(--admin-muted)",fontSize:10}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="label" width={105} tick={{fill:"var(--admin-muted)",fontSize:10}} tickFormatter={value=>value.length>16?value.slice(0,15)+"…":value} axisLine={false} tickLine={false}/><Tooltip cursor={{fill:"var(--admin-accent-soft)"}} contentStyle={{background:"var(--admin-surface)",border:"1px solid var(--admin-line)",borderRadius:12,color:"var(--admin-ink)",fontSize:12}} itemStyle={{color:"var(--admin-ink)"}}/>{series.map(item=><Bar key={item.key} dataKey={item.key} name={item.label} stackId="formats" fill={`url(#${id}-${item.key})`} hide={hidden.includes(item.key)} barSize={22} radius={[4,4,4,4]} isAnimationActive={false}/>)}</BarChart></ResponsiveContainer></div>;

}

function timeLabel(at:string,day=false){return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",...(day?{day:"2-digit",month:"short"}:{hour:"2-digit",minute:"2-digit"})}).format(new Date(at));}

function ChartTip({active,payload,label,unit=""}:{active?:boolean;payload?:readonly {value?:number|string;name?:string;payload?:{at?:string;label?:string;value?:number}}[];label?:string|number;unit?:string}){

  if(!active||!payload?.length)return null;

  const point=payload[0],at=point.payload?.at;

  return <div className={s.tooltip}><span>{at?`${timeLabel(at,true)} · ${timeLabel(at)} IST`:point.payload?.label??label}</span><strong>{typeof point.value==="number"?point.value.toLocaleString("en-IN",{maximumFractionDigits:1}):point.value}{unit}</strong></div>;

}

export function AdminLineChart({rows,label,unit="%",max=100,color="#ed8c30",showCaption=true}:{color?:string;showCaption?:boolean;rows:{at:string;value:number|null}[];label:string;unit?:string;max?:number}){

  const id=useId().replaceAll(":",""),points=rows.filter(row=>Number.isFinite(Date.parse(row.at))).map(row=>({...row,value:row.value!==null&&Number.isFinite(row.value)?row.value:null}));

  if(points.filter(row=>row.value!==null).length<2)return <div className={s.empty}>Waiting for two observations.</div>;

  const percent=unit==="%",upper=percent?100:Math.max(1,max,...points.map(row=>row.value??0));

  const spansDays=timeLabel(points.at(-1)!.at,true)!==timeLabel(points[0].at,true);

  return <div className={s.chart} role="group" aria-label={`${label} history`}><ResponsiveContainer width="100%" height={250} initialDimension={{width:600,height:250}}><ComposedChart data={points} margin={{top:14,right:12,bottom:0,left:-12}} accessibilityLayer>

    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={.32}/><stop offset="100%" stopColor={color} stopOpacity={.015}/></linearGradient></defs>

    <CartesianGrid stroke="var(--admin-line)" strokeDasharray="3 5" vertical={false}/>

    <YAxis domain={[0,upper]} ticks={percent?[0,20,40,60,80,100]:undefined} width={54} axisLine={false} tickLine={false} tickFormatter={value=>`${compact(value)}${unit}`} tick={{fill:"var(--admin-muted)",fontSize:10}}/>

    <XAxis dataKey="at" minTickGap={65} interval="preserveStartEnd" tickLine={false} axisLine={false} tickMargin={12} tickFormatter={at=>timeLabel(at,spansDays)} tick={{fill:"var(--admin-muted)",fontSize:10}}/>

    <Tooltip content={<ChartTip unit={unit}/>} cursor={{stroke:"#cb9a61",strokeDasharray:"4 4"}}/>

    <Area type="monotone" dataKey="value" stroke="none" fill={`url(#${id})`} isAnimationActive={false} connectNulls={false}/>

    <Line type="monotone" dataKey="value" name={label} stroke={color} strokeWidth={2.5} dot={false} activeDot={{r:5,fill:color,stroke:"#fff",strokeWidth:3}} isAnimationActive={false} connectNulls={false}/>

  </ComposedChart></ResponsiveContainer>{showCaption&&<div className={s.chartCaption}><span>{points.length} observations</span><span>IST</span></div>}</div>;

}

export function AdminTrendBadge({trend}:{trend:AdminTrend|null|undefined}){

  if(!trend)return null;

  return <span className={s.delta} data-down={trend.change<0}>{trend.change<0?<TrendDownIcon size={12} aria-hidden="true"/>:<TrendUpIcon size={12} aria-hidden="true"/>} {trend.change>0?"+":""}{trend.change} <small>last 7 days</small></span>;

}

export function AdminSparkline({trend}:{trend:AdminTrend|null|undefined}){

  const id=useId().replaceAll(":",""),color=trend&&trend.change<0?"#f39422":"#10af82";

  if(!trend)return <span className={s.noHistory}>History unavailable</span>;

  return <div className={s.sparkline} aria-label="Retained records over the last seven days"><ResponsiveContainer width="100%" height={64} initialDimension={{width:300,height:64}}><ComposedChart data={trend.points} margin={{top:7,bottom:4,right:5,left:2}}><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={.2}/><stop offset="100%" stopColor={color} stopOpacity={0}/></linearGradient></defs><YAxis hide domain={['dataMin','dataMax']}/><Tooltip content={<ChartTip/>}/><Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.2} fill={`url(#${id})`} isAnimationActive={false}/></ComposedChart></ResponsiveContainer></div>;

}

export function AdminDistribution({rows,label,onSelect}:{rows:{label:string;value:number;color?:string}[];label:string;onSelect?:(name:string)=>void}){

  const [selected,setSelected]=useState<number|null>(null),data=rows.filter(row=>row.value>0),total=data.reduce((sum,row)=>sum+row.value,0),point=selected===null?null:data[selected];

  if(!total)return <div className={s.empty}>No observations in this period.</div>;

  return <div className={s.distribution}><div className={s.donut} role="group" aria-label={`${label} distribution`}><ResponsiveContainer width="100%" height={190} initialDimension={{width:240,height:190}}><PieChart accessibilityLayer><Pie data={data} dataKey="value" nameKey="label" innerRadius={67} outerRadius={83} paddingAngle={5} cornerRadius={6} stroke="none" isAnimationActive={false} onMouseEnter={(_,index)=>setSelected(index)} onMouseLeave={()=>setSelected(null)} onClick={(_,index)=>{setSelected(index);onSelect?.(data[index].label);}}>{data.map((row,index)=><Cell key={row.label} fill={row.color??colors[index%colors.length]} opacity={selected===null||selected===index?1:.35}/>)}</Pie><Tooltip content={<ChartTip/>}/></PieChart></ResponsiveContainer><div className={s.donutCenter}><strong>{(point?.value??total).toLocaleString("en-IN")}</strong><span>{point?.label??label}</span></div></div><div className={s.legend}>{data.map((row,index)=><button key={row.label} type="button" onMouseEnter={()=>setSelected(index)} onMouseLeave={()=>setSelected(null)} onFocus={()=>setSelected(index)} onBlur={()=>setSelected(null)} onClick={()=>{setSelected(index);onSelect?.(row.label);}}><i style={{background:row.color??colors[index%colors.length]}}/><span>{row.label}</span><strong>{row.value.toLocaleString("en-IN")}</strong><small>{Math.round(row.value/total*100)}%</small></button>)}</div></div>;

}

export function AdminRankChart({rows,label="Requests",height,max}:{max?:number;height?:number;rows:{label:string;value:number}[];label?:string}){

  const data=rows.slice(0,12);

  if(!data.length)return <div className={s.empty}>No observations in this period.</div>;

  return <div className={s.rankChart} role="group" aria-label={`${label} ranking`}><ResponsiveContainer width="100%" height={height??Math.max(170,data.length*39)} initialDimension={{width:500,height:300}}><BarChart data={data} layout="vertical" margin={{left:0,right:38,top:2,bottom:4}} accessibilityLayer><CartesianGrid stroke="var(--admin-line)" horizontal={false} strokeDasharray="3 5"/><XAxis type="number" hide domain={max===undefined?undefined:[0,max]} allowDataOverflow={max!==undefined}/><YAxis type="category" dataKey="label" width={125} axisLine={false} tickLine={false} tick={{fontSize:10,fill:"var(--admin-muted)"}} tickFormatter={value=>value.length>21?value.slice(0,20)+"…":value}/><Tooltip content={<ChartTip/>} cursor={{fill:"var(--admin-chart-hover, #fff4df)"}}/><Bar name={label} dataKey="value" radius={[0,6,6,0]} barSize={13} isAnimationActive={false} label={{position:"right",fill:"var(--admin-muted)",fontSize:10,formatter:value=>compact(Number(value??0))}}>{data.map((row,index)=><Cell key={row.label} fill={colors[index%colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></div>;

}

export function AdminRequestsChart({traffic,period:controlled,onPeriod}:{traffic:OperationsSnapshot["traffic"];period?:"hour"|"today"|"week";onPeriod?:(value:"hour"|"today"|"week")=>void}){

  const [local,setPeriod]=useState<"hour"|"today"|"week">("today"),period=controlled??local;

  const t:TrafficWindow|undefined=traffic.windows?.[period]??(period==="today"?traffic:undefined);

  return <div><div className={s.requestHeader}><div><strong>{t?.requests.toLocaleString("en-IN")??"—"}</strong><span>HTTP requests</span></div><div className={s.segmented} role="group" aria-label="Request period">{([['hour','Last hour'],['today','Today'],['week','7 days']] as const).map(([value,label])=><button key={value} type="button" aria-pressed={period===value} onClick={()=>{setPeriod(value);onPeriod?.(value);}}>{label}</button>)}</div></div>{t?<><AdminLineChart rows={t.hourly.map(row=>({at:row.at,value:row.requests}))} label="Requests" unit="" max={Math.max(1,...t.hourly.map(row=>row.requests))}/><p className={s.coverage}>{t.partial?"Available logs":"Period"} · {timeLabel(t.from,true)} {timeLabel(t.from)} – {timeLabel(t.to,true)} {timeLabel(t.to)} IST</p></>:<div className={s.empty}>This period is not available in the latest observation. Refresh to retry.</div>}</div>;

}

