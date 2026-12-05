import type { EventNewsEntry } from "./types";

const categoryKey = (value?: string) => value?.trim().toLowerCase() ?? "";

export function eventNewsCategories(entries: EventNewsEntry[]) {
  const labels = new Map<string,string>();
  for (const { category } of entries) {
    const label = category?.trim();
    const key = categoryKey(label);
    if (label && !labels.has(key)) labels.set(key, label);
  }
  return [...labels.values()];
}

export function newestEventNews(entries:EventNewsEntry[],category="All") {
  return [...entries].filter(entry=>category==="All"||categoryKey(entry.category)===categoryKey(category)).sort((a,b)=>Date.parse(b.publishedAt??b.publishedOn)-Date.parse(a.publishedAt??a.publishedOn));
}

export function filterEventNews(entries:EventNewsEntry[],filters:{category:string;event:string;query:string;sort:string}){
  const query=filters.query.trim().toLowerCase();
  const rows=newestEventNews(entries,filters.category==="__uncategorized__"?"All":filters.category).filter(entry=>(filters.category!=="__uncategorized__"||!entry.category?.trim())&&(filters.event==="all"||(entry.eventId||"none")===filters.event)&&(!query||[entry.title,entry.summary,entry.category,entry.eventName,...(entry.metrics??[]).flatMap(metric=>[metric.label,metric.value])].filter(Boolean).join(" ").toLowerCase().includes(query)));
  return filters.sort==="oldest"?rows.reverse():rows;
}
