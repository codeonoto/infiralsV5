export function accountDeletionTime(dueAt:string|null,now:number,serverOffset=0) {
 const deadline=Date.parse(dueAt??"");
 const remaining=Number.isFinite(deadline)?Math.max(0,deadline-now-serverOffset):0;
 const seconds=Math.ceil(remaining/1000);
 const label=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(value=>String(value).padStart(2,"0")).join(":");
 return {remaining,label};
}
