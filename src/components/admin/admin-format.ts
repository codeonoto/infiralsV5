export const formatNumber=(n:number)=>new Intl.NumberFormat("en-IN").format(n);
export const formatBytes=(n:number|null|undefined)=>n==null?"—":n<1024**2?`${(n/1024).toFixed(0)} KB`:n<1024**3?`${(n/1024**2).toFixed(1)} MB`:`${(n/1024**3).toFixed(1)} GB`;
export const formatDate=(value:string|null|undefined,withTime=true,withYear=false)=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",...(withYear?{year:"numeric"}:{}),...(withTime?{hour:"2-digit",minute:"2-digit"}:{})}).format(new Date(value))+(withTime?" IST":""):"—";
export const formatDuration=(n:number|null)=>n===null?"—":n>=86400?`${Math.floor(n/86400)}d ${Math.floor(n%86400/3600)}h`:`${Math.floor(n/3600)}h ${Math.floor(n%3600/60)}m`;
export const formatPercent=(n:number)=>`${Math.max(0,Math.min(100,n)).toFixed(1)}%`;
