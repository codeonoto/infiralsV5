/** Display timestamps in India; keep machine-readable dates unchanged. */
export function formatContentDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}
export function formatContentDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(date);
  return formatContentDate(value) + " · " + time + " IST";
}

/** Reader-facing date: coverage for News, publication for Blogs and Guides. */
export function articleBylineDate({kind,publishedAt,coverageDate,showPublishedTime=false}:{kind:"blog"|"guide"|"news";publishedAt:string;coverageDate?:string;showPublishedTime?:boolean}){
  const label=kind==="news"?"Coverage date":"Published";
  const date=new Date(publishedAt);
  const valid=Number.isFinite(date.getTime());
  const parts=valid?Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date).map(part=>[part.type,part.value])):{};
  const day=kind==="news"&&coverageDate?coverageDate:valid?`${parts.year}-${parts.month}-${parts.day}`:"";
  const withTime=showPublishedTime&&valid;
  const value=day?`${day}T${withTime?`${parts.hour}:${parts.minute}`:"12:00"}:00+05:30`:"";
  return {label,value:withTime?value:day,text:withTime?formatContentDateTime(value):formatContentDate(value)};
}
