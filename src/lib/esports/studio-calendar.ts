export const isoDay=(date:Date)=>date.toISOString().slice(0,10);
export function validIsoDay(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&isoDay(new Date(value))===value;}
export function calendarDays(month:string){
  const first=new Date(month+"-01T00:00:00Z"),start=new Date(first);
  start.setUTCDate(1-(first.getUTCDay()+6)%7);
  return Array.from({length:42},(_,i)=>{const date=new Date(start);date.setUTCDate(start.getUTCDate()+i);return isoDay(date);});
}
export function shiftCalendarDay(value:string,amount:number){const date=new Date(value+"T00:00:00Z");date.setUTCDate(date.getUTCDate()+amount);return isoDay(date);}
export function shiftCalendarMonth(value:string,amount:number){const date=new Date(value+"-01T00:00:00Z");date.setUTCMonth(date.getUTCMonth()+amount);return isoDay(date).slice(0,7);}
