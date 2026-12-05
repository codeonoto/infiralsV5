export const esportsTimeZone="Asia/Kolkata";
function instant(value:string|number|Date):Date {
  return value instanceof Date?value:new Date(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value+"T00:00:00+05:30":value);
}
export function esportsIsoDay(value:string|number|Date,timeZone=esportsTimeZone):string {
  const date=instant(value);if(!Number.isFinite(date.getTime()))return "";
  const parts=new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"2-digit",day:"2-digit",timeZone}).formatToParts(date);
  const part=(key:string)=>parts.find(p=>p.type===key)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function formatEsportsDate(value:string|number|Date):string {
  const day=esportsIsoDay(value);return day?day.split("-").reverse().join("-"):"—";
}
export function formatEsportsTime(value:string|number|Date):string {
  const date=instant(value);if(!Number.isFinite(date.getTime()))return "—";
  return new Intl.DateTimeFormat("en-US",{hour:"2-digit",minute:"2-digit",hour12:true,timeZone:esportsTimeZone}).format(date)+" IST";
}
export const formatEsportsDateTime=(value:string|number|Date)=>`${formatEsportsDate(value)} · ${formatEsportsTime(value)}`;
const inputClock = new Intl.DateTimeFormat("en-GB",{ timeZone:esportsTimeZone, hour:"2-digit", minute:"2-digit", hourCycle:"h23" });
export function esportsDateTimeInput(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return `${esportsIsoDay(value)}T${inputClock.format(new Date(value))}`;
}
export function formatIstClock(value:string):string {
  const match=value.match(/^(\d{1,2}):(\d{2})(?:\s*IST)?$/i);
  return match?formatEsportsTime(`2000-01-01T${match[1].padStart(2,"0")}:${match[2]}:00+05:30`):value;
}
export const dateInputToIso=(value:string)=>/^\d{2}-\d{2}-\d{4}$/.test(value)?value.split("-").reverse().join("-"):value;
export const dateInputDisplay=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split("-").reverse().join("-"):value;
