import "server-only";
import {readFile,stat} from "node:fs/promises";

export type OperationLog={at:string;level:number;message:string};
export type OperationService={id:string;name:string;kind:"service"|"container";state:string;detail:string;memoryBytes:number|null;cpuPercent?:number;cpuTotalNs?:number|null;uptime:number|null;restarts:number|null;logs:OperationLog[]};
export type TrafficWindow={from:string;to:string;partial?:boolean;requests:number;uniqueClients:number;bytesSent:number;statuses:Record<string,number>;paths:{path:string;requests:number}[];serverErrorPaths?:{path:string;errors:number}[];hourly:{at:string;requests:number}[];devices:Record<string,number>;referrers:{host:string;requests:number}[];source:string;windowHours:number};
export type OperationsSnapshot={
  version:number;checkedAt:string;
  host:{memoryTotal:number;memoryUsed:number;diskTotal:number;diskFree:number;uptime:number;load:number;cores:number;cpuPercent:number|null;swapUsed:number};
  services:OperationService[];
  history:{at:string;cpu:number|null;memory:number;load:number;services?:{id:string;memoryBytes:number|null;cpuPercent?:number}[]}[];
  deployment:{activeSlot:string;sha:string;branch:string;changedAt:string|null;lastResult:string|null;failedSha:string|null;releases:{sha:string;createdAt:string;slot:string|null;state:string}[];branches:{name:string;sha:string;at:string;subject:string}[];commits:{sha:string;parents:string[];at:string;subject:string}[]};
  traffic:TrafficWindow&{windows?:Partial<Record<"hour"|"today"|"week",TrafficWindow>>};
  alerts:{code:string;message:string;critical:boolean}[];
  backupCheck:{checkedAt:string|null;status:string|null;issues:unknown[]};
  media:{files:number;bytes:number};
};

function projectTraffic(t:TrafficWindow):TrafficWindow{return {from:t.from,to:t.to,partial:t.partial,requests:t.requests,uniqueClients:t.uniqueClients,bytesSent:t.bytesSent,statuses:Object.fromEntries(Object.entries(t.statuses).filter(([key])=>/^[1-5]xx$/.test(key))),paths:t.paths.slice(0,12).map(p=>({path:p.path,requests:p.requests})),serverErrorPaths:t.serverErrorPaths?.slice(0,12).map(({path,errors})=>({path,errors})),hourly:t.hourly.slice(-170).map(p=>({at:p.at,requests:p.requests})),devices:Object.fromEntries(Object.entries(t.devices).filter(([key])=>["Bot","Mobile","Desktop / other"].includes(key))),referrers:t.referrers.slice(0,6).map(r=>({host:r.host,requests:r.requests})),source:t.source,windowHours:t.windowHours};}

let cached:{at:number;value:OperationsSnapshot|null}|undefined;
export function projectOperations(raw:OperationsSnapshot):OperationsSnapshot{
  const h=raw.host,d=raw.deployment,t=raw.traffic;
  return {
    version:1,checkedAt:raw.checkedAt,
    host:{memoryTotal:h.memoryTotal,memoryUsed:h.memoryUsed,diskTotal:h.diskTotal,diskFree:h.diskFree,uptime:h.uptime,load:h.load,cores:h.cores,cpuPercent:h.cpuPercent,swapUsed:h.swapUsed},
    services:raw.services.slice(0,20).map(s=>({id:s.id,name:s.name,kind:s.kind,state:s.state,detail:s.detail,memoryBytes:s.memoryBytes,cpuPercent:s.cpuPercent,uptime:s.uptime,restarts:s.restarts,logs:s.logs.slice(-18).map(l=>({at:l.at,level:l.level,message:l.message}))})),
    history:raw.history.slice(-90).map(p=>({at:p.at,cpu:p.cpu,memory:p.memory,load:p.load,services:p.services?.slice(0,20).map(s=>({id:s.id,memoryBytes:s.memoryBytes,cpuPercent:s.cpuPercent}))})),
    deployment:{activeSlot:d.activeSlot,sha:d.sha,branch:d.branch,changedAt:d.changedAt,lastResult:d.lastResult,failedSha:d.failedSha,releases:d.releases.slice(0,16).map(r=>({sha:r.sha,createdAt:r.createdAt,slot:r.slot,state:r.state})),branches:d.branches.slice(0,30).map(b=>({name:b.name,sha:b.sha,at:b.at,subject:b.subject})),commits:d.commits.slice(0,30).map(c=>({sha:c.sha,parents:c.parents.slice(0,8),at:c.at,subject:c.subject}))},
    traffic:{...projectTraffic(t),windows:t.windows?Object.fromEntries(Object.entries(t.windows).filter(([key])=>["hour","today","week"].includes(key)).map(([key,value])=>[key,projectTraffic(value!)])):undefined},
    alerts:raw.alerts.slice(0,30).map(a=>({code:a.code,message:a.message,critical:a.critical})),
    backupCheck:{checkedAt:raw.backupCheck.checkedAt,status:raw.backupCheck.status,issues:raw.backupCheck.issues.slice(0,30).map(item=>{const i=item as {code?:string;message?:string};return {code:i.code,message:i.message};})},
    media:{files:raw.media.files,bytes:raw.media.bytes},
  };
}
export async function adminOperations():Promise<OperationsSnapshot|null>{
  if(cached&&Date.now()-cached.at<5000)return cached.value;
  try{
    const file=process.env.INFIRALS_ADMIN_OPS_FILE||"/var/lib/infirals-admin-observer/latest.json";
    if((await stat(file)).size>3*1024*1024)throw Error("Snapshot too large");
    const raw=JSON.parse(await readFile(file,"utf8"));
    if(raw.version!==1||!Number.isFinite(Date.parse(raw.checkedAt))||!raw.host||!Array.isArray(raw.services)||!raw.deployment||!raw.traffic)throw Error("Invalid observation snapshot");
    // Return only the observer's explicit public projection. Never serialize its
    // internal counters, environment, raw request records, or database credentials.
    const value=projectOperations(raw);
    cached={at:Date.now(),value};return value;
  }catch{cached={at:Date.now(),value:null};return null;}
}
