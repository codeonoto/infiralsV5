"use client";

import {useMemo,useState} from "react";

import {articleAuthorNames,articleCalendarDay,articleChartMaximum} from "@/lib/admin/article-analytics-model";

import type {RoomArticle} from "@/lib/admin/article-room";

import type {ArticleStatistics} from "@/lib/admin/article-statistics";

import type {EditorTopic} from "@/lib/admin/article-editor-model";

import {AdminPanel,AdminEmpty,AdminLineChart,AdminDistribution} from "./admin-ui";

import {AdminSelect} from "./admin-controls";

import {AdminRankChart} from "./admin-charts";

import s from "./article-room.module.css";

import dashboard from "./admin-insights.module.css";

export function ArticleAnalytics({articles,topics,statistics,onTopic,onOpen}:{articles:RoomArticle[];topics:EditorTopic[];statistics?:ArticleStatistics;onOpen:(id:string)=>void;onTopic:(id:string,kind:RoomArticle["kind"])=>void}){

  const [author,setAuthor]=useState("all"),[metric,setMetric]=useState("articles"),[period,setPeriod]=useState("30");

  const authors=useMemo(()=>Array.from(new Set(articles.flatMap(row=>articleAuthorNames(row.author)))).sort(),[articles]);

  const rows=articles.filter(row=>(author==="all"||articleAuthorNames(row.author).includes(author))&&(metric!=="views"||statistics?.byArticle[row.id]?.views!=null));

  const value=(row:RoomArticle)=>metric==="articles"?1:statistics?.byArticle[row.id]?.views??0;

  const authorRows=(author==="all"?authors:[author]).map(label=>({label,value:rows.filter(row=>articleAuthorNames(row.author).includes(label)).reduce((sum,row)=>sum+value(row),0)})).sort((a,b)=>b.value-a.value);

  const topicRows=topics.filter(topic=>rows.some(row=>row.kind===topic.kind&&row.topic.toLowerCase()===topic.id)).map(topic=>({...topic,label:`${topic.label} · ${topic.kind}`,value:rows.filter(row=>row.kind===topic.kind&&row.topic.toLowerCase()===topic.id).reduce((sum,row)=>sum+value(row),0)})).sort((a,b)=>b.value-a.value);

  const today=articleCalendarDay(new Date().toISOString())!;

  const history=Array.from({length:Number(period)},(_,i)=>{

    const at=new Date(Date.parse(`${today}T12:00:00+05:30`)-(Number(period)-1-i)*86400000).toISOString();

    return {at,value:rows.filter(row=>articleCalendarDay(row.date)===articleCalendarDay(at)).length};

  });

  const mostViewed=rows.filter(row=>statistics?.byArticle[row.id]?.views!=null).sort((a,b)=>(statistics?.byArticle[b.id]?.views??0)-(statistics?.byArticle[a.id]?.views??0)).slice(0,7);

  const formatRows=(["news","guide","blog"] as const).map(kind=>({label:{news:"News",guide:"Guides",blog:"Blogs"}[kind],value:rows.filter(row=>row.kind===kind).reduce((sum,row)=>sum+value(row),0)}));
  const viewedRows=mostViewed.map(row=>({label:row.title,value:statistics!.byArticle[row.id].views!}));
  const label=metric==="views"?"Page views":"Articles";

  return <section className={s.analytics} aria-label="Editorial analytics">

    <div className={s.analyticsHeading}><h2>Editorial insights</h2><div className={s.analyticsControls}><AdminSelect label="Author" value={author} onChange={setAuthor} options={[{value:"all",label:"All authors"},...authors.map(name=>({value:name,label:name}))]}/><AdminSelect label="Measure" value={metric} onChange={setMetric} options={[{value:"articles",label:"Articles"},{value:"views",label:"Page views",disabled:!statistics?.viewsAvailable}]}/></div></div>

    <div className={`${dashboard.split} ${s.analyticsCards}`}>

      <AdminPanel title="Authors"><AdminRankChart height={250} max={articleChartMaximum(authorRows)} rows={authorRows} label={label}/></AdminPanel>

      <AdminPanel title="Topics" action={<AdminSelect label="Open topic" value="" placeholder="Choose topic" options={topicRows.map(topic=>({value:`${topic.kind}:${topic.id}`,label:topic.label}))} onChange={value=>{const topic=topicRows.find(topic=>`${topic.kind}:${topic.id}`===value);if(topic)onTopic(topic.id,topic.kind);}}/>}><AdminRankChart height={250} max={articleChartMaximum(topicRows)} rows={topicRows} label={label}/></AdminPanel>

      <AdminPanel title="Articles by date" action={<AdminSelect label="Period" value={period} onChange={setPeriod} options={[{value:"30",label:"30 days"},{value:"90",label:"90 days"}]}/>}><AdminLineChart rows={history} label="Articles" unit="" max={articleChartMaximum(history)} color="var(--admin-chart-start)" showCaption={false}/></AdminPanel>

      <AdminPanel title="Articles by format"><AdminRankChart height={250} max={articleChartMaximum(formatRows)} rows={formatRows} label={label}/></AdminPanel>

      <AdminPanel title="Reader feedback">{statistics?.feedbackAvailable?<AdminDistribution label="Votes" rows={[{label:"Helpful",value:rows.reduce((sum,row)=>sum+(statistics.byArticle[row.id]?.yes??0),0),color:"var(--admin-chart-start)"},{label:"Not helpful",value:rows.reduce((sum,row)=>sum+(statistics.byArticle[row.id]?.no??0),0),color:"var(--admin-chart-end)"}]}/>:<AdminEmpty title="Feedback unavailable"/>}</AdminPanel>

      <AdminPanel title="Most viewed"><AdminRankChart height={250} max={articleChartMaximum(viewedRows)} rows={viewedRows} label="Page views"/><details className={s.articleShortcuts}><summary>Articles</summary>{mostViewed.map(row=><button key={row.id} onClick={()=>onOpen(row.id)}>{row.title}</button>)}</details></AdminPanel>

    </div>

  </section>;

}

