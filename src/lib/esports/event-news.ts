import type { EventNewsEntry } from "./types";

export function newestEventNews(entries:EventNewsEntry[],category="All") {
  return [...entries].filter(entry=>category==="All"||entry.category===category).sort((a,b)=>Date.parse(b.publishedAt??b.publishedOn)-Date.parse(a.publishedAt??a.publishedOn));
}

export function filterEventNews(entries:EventNewsEntry[],filters:{category:string;event:string;query:string;sort:string}){
  const query=filters.query.trim().toLowerCase();
  const rows=newestEventNews(entries,filters.category==="__uncategorized__"?"All":filters.category).filter(entry=>(filters.category!=="__uncategorized__"||!entry.category)&&(filters.event==="all"||(entry.eventId||"none")===filters.event)&&(!query||[entry.title,entry.summary,entry.category,entry.eventName,...(entry.metrics??[]).flatMap(metric=>[metric.label,metric.value])].filter(Boolean).join(" ").toLowerCase().includes(query)));
  return filters.sort==="oldest"?rows.reverse():rows;
}
