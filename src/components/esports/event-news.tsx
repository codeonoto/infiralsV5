"use client";

import Image from "next/image";
import Link from "next/link";
import { formatEsportsDate,formatEsportsDateTime } from "@/lib/esports/date-time";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRightIcon, BroadcastIcon, ChartBarIcon, TrophyIcon } from "@phosphor-icons/react";
import type { EventNewsEntry } from "@/lib/esports/types";
import { eventNewsCategories, filterEventNews } from "@/lib/esports/event-news";
import { EsportsFrameDivider, EsportsSectionFrame } from "./esports-section-frame";
import { EsportsSectionSearch } from "./esports-section-search";
import { EsportsSelect } from "./esports-select";
import { EsportsEmptyState } from "./esports-empty-state";
import s from "./event-news.module.css";

const date=(value:string)=>formatEsportsDate(new Date(value+"T00:00:00Z"));
export function EventNewsChart({chart}:{chart:NonNullable<EventNewsEntry["chart"]>}) {
  const maximum=Math.max(0,...chart.points.map(point=>point.value));
  const magnitude=10**Math.floor(Math.log10((maximum||1)/4));
  const step=([1,2,2.5,5,10].find(value=>value*magnitude>=(maximum||1)/4)??10)*magnitude;
  const ceiling=Math.ceil((maximum||1)/step)*step;
  const intervals=Math.round(ceiling/step);
  const number=new Intl.NumberFormat("en-GB");
  const axisNumber=new Intl.NumberFormat("en-GB",{notation:"compact",maximumFractionDigits:1});
  return <figure className={s.chart} aria-label={chart.title} style={{"--chart-intervals":intervals} as CSSProperties}>
    <figcaption><strong>{chart.title}</strong><span>{chart.unit}</span></figcaption>
    <ul className={s.chartPlot}>{chart.points.map(point=><li key={point.label}>
      <div className={s.chartLabel}><span>{point.label}</span><strong>{number.format(point.value)}</strong></div>
      <div className={s.chartTrack} aria-hidden="true"><span style={{width:(100*Math.max(0,point.value)/ceiling)+"%"}} /></div>
    </li>)}</ul>
    <div className={s.chartAxis} aria-hidden="true">{Array.from({length:intervals+1},(_,index)=><span key={index} style={{left:(100*index/intervals)+"%"}}>{axisNumber.format(step*index)}</span>)}</div>
  </figure>;
}
export function EventNews({entries,title="News",framed=false}:{entries:EventNewsEntry[];title?:string;framed?:boolean}) {
  const [category,setCategory]=useState("All"),[event,setEvent]=useState("all"),[query,setQuery]=useState(""),[sort,setSort]=useState("newest");
  const titleId=useId();
  const listRef=useRef<HTMLOListElement>(null);
  const rows=filterEventNews(entries,{category,event,query,sort});
  const events=[...new Map(entries.filter(entry=>entry.eventId).map(entry=>[entry.eventId!,entry.eventName||entry.eventId!])).entries()];
  const categories=["All",...eventNewsCategories(entries),...(entries.some(entry=>!entry.category?.trim()) ? ["__uncategorized__"] : [])];
  useEffect(()=>{
    const list=listRef.current;
    if(!list)return;
    const cards=Array.from(list.children) as HTMLLIElement[];
    let frame=0;
    function measure(){
      if(!list)return;
      const gap=parseFloat(getComputedStyle(list).getPropertyValue("--news-gap"))||0;
      for(const card of cards){
        const story=card.firstElementChild;
        if(!story)continue;
        const span=`span ${Math.ceil(story.getBoundingClientRect().height+gap)}`;
        if(card.style.gridRowEnd!==span)card.style.gridRowEnd=span;
      }
      list.dataset.masonry="ready";
    }
    const observer=new ResizeObserver(()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(measure);
    });
    for(const card of cards)if(card.firstElementChild)observer.observe(card.firstElementChild);
    measure();
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(frame);
      delete list.dataset.masonry;
      for(const card of cards)card.style.removeProperty("grid-row-end");
    };
  },[entries,category,event,query,sort]);
  if (framed && !entries.length) return <EsportsSectionFrame title={title}>
    <EsportsEmptyState title="No news yet" description="No stories have been published for this game."/>
  </EsportsSectionFrame>;
  const Panel = framed ? "div" : "section";
  const panel = <Panel className={s.panel} data-framed={framed || undefined} aria-labelledby={framed ? undefined : titleId}>
    {!framed && <header className={s.header}><h2 id={titleId}>{title}</h2><span>{entries.length} stories</span></header>}
    <div className={s.newsTools} data-sticky={framed}>
      <div className={s.searchTools}>
        <EsportsSectionSearch label="Search news" placeholder="Title, team or event" value={query} onValueChange={setQuery}/>
        <EsportsSelect label="Event" value={event} onValueChange={setEvent} options={[{value:"all",label:"All events"},{value:"none",label:"Game news only"},...events.map(([value,label])=>({value,label}))]}/>
        <EsportsSelect label="Sort" value={sort} onValueChange={setSort} options={[{value:"newest",label:"Newest first"},{value:"oldest",label:"Oldest first"}]}/>
      </div>
      <div className={s.filters}><div className={s.categoryTabs} role="group" aria-label="News category">{categories.map(value=><button className={s.categoryTab} key={value} type="button" aria-pressed={category===value} onClick={()=>setCategory(value)}><span>{value==="All"?"All categories":value==="__uncategorized__"?"No category":value}</span></button>)}</div><div className={s.filterActions}><span className={s.storyCount} aria-live="polite">{rows.length} {rows.length===1?"story":"stories"}</span><button className={s.clearFilters} type="button" disabled={category==="All"&&event==="all"&&!query&&sort==="newest"} onClick={()=>{setCategory("All");setEvent("all");setQuery("");setSort("newest");}}>Clear filters</button></div></div>
    </div>
    {framed && <EsportsFrameDivider />}
    <ol ref={listRef} className={s.list}>{rows.map(entry=>{const Icon=entry.category==="Records"?ChartBarIcon:entry.category==="Watch parties"?BroadcastIcon:TrophyIcon;return <li key={entry.id} data-event-news={entry.id} data-news-category={entry.category} style={entry.categoryColor?{"--news-color":entry.categoryColor,"--news-ink":"var(--es-ink)","--news-fill":`color-mix(in srgb,${entry.categoryColor} 18%,var(--es-bg))`,"--news-hatch":`color-mix(in srgb,${entry.categoryColor} 55%,var(--es-bg))`} as CSSProperties:undefined}><article className={s.story}>
      <div className={s.strip} aria-hidden="true" />
      <header className={s.cardHeader}><span><Icon size={15} aria-hidden="true" />{entry.category||"News"}</span><time dateTime={entry.displayAt??entry.publishedOn}>{entry.displayAt?formatEsportsDateTime(entry.displayAt):date(entry.publishedOn)}</time></header>
      <div className={s.body}><span className={s.eventLabel}>{entry.eventName||entry.eventId||"Game news"}</span><h3>{entry.title}</h3><p>{entry.summary}</p>
        {!!entry.metrics?.length&&<dl className={s.metrics}>{entry.metrics.map(metric=><div key={metric.label+metric.value}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>}
        {entry.chart&&<EventNewsChart chart={entry.chart} />}{entry.charts?.map((chart,index)=><EventNewsChart key={index} chart={chart}/>)}{entry.images?.map((image,index)=><Image className={s.newsImage} key={image.src+index} src={image.src} alt={image.alt} width={960} height={540} unoptimized/>)}
        {entry.note&&<p className={s.note}>{entry.note}</p>}
      </div>
      <footer className={s.sources}>
        {entry.articlePath && <Link href={entry.articlePath}><span>Read article</span><ArrowUpRightIcon size={15} aria-hidden="true"/></Link>}
        {entry.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer"><span>{source.label}</span><ArrowUpRightIcon size={15} aria-hidden="true" /></a>)}
      </footer>
    </article></li>})}</ol>{!rows.length&&<EsportsEmptyState announce title="No matching stories" description="Try another category or search term."/>}
  </Panel>;
  return framed ? <EsportsSectionFrame title={title}>{panel}</EsportsSectionFrame> : panel;
}
