/** Credit labels sometimes include the same person's handle in parentheses. */
export function articleAuthorNames(credit:string):string[]{
  return Array.from(new Set(credit.split(", ").map(name=>name.replace(/\s*\([^)]*\)\s*$/," ").trim()).filter(Boolean)));
}

/** Calendar buckets must use the publication workspace's IST day. */
export function articleCalendarDay(value:string|null):string|null{
  if(!value||!Number.isFinite(Date.parse(value)))return null;
  return new Date(Date.parse(value)+330*60000).toISOString().slice(0,10);
}

export function articleChartMaximum(rows:readonly {value:number|null}[]):number{
  return Math.max(0,...rows.map(row=>row.value).filter((value):value is number=>typeof value==="number"&&Number.isFinite(value)))+10;
}
