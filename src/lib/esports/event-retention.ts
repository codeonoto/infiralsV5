export const eventRetentionDays=28;
export const eventRetentionMs=eventRetentionDays*24*60*60*1000;
export function eventExpiry(deletedAt:string|Date):number{return new Date(deletedAt).getTime()+eventRetentionMs;}
export function eventDaysRemaining(deletedAt:string|Date,now:number):number{return Math.max(0,Math.ceil((eventExpiry(deletedAt)-now)/86400000));}
