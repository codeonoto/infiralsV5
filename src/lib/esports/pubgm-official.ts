import "server-only";
import { unstable_cache } from "next/cache";
import teamIds from "./pmgo-official-team-map.json";
import { ongoingEventRecords } from "./ongoing-events";
import { normalizeOfficialPmgo, type OfficialPhase, type OfficialRank } from "./pubgm-official-adapter";
import type { PubgmOfficialFeed } from "./types";

const origin="https://prod-pubgm-sg-esports.playerinfinite.com";
async function query<T>(path:"get_event_info"|"get_event_team_rank",body:Record<string,number>):Promise<T> {
  const response=await fetch(`${origin}/logic/${path}`,{method:"POST",headers:{"Content-Type":"application/json; charset=UTF-8"},body:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error("Official event source unavailable");
  const result=await response.json();
  if(result.code!==0||result.data===undefined)throw new Error("Invalid official event response");
  return result.data as T;
}

export async function importOfficialPmgoFeed():Promise<PubgmOfficialFeed> {
  const checkedAt=new Date().toISOString();
  if(process.env.NODE_ENV!=="development")return {state:"unavailable",checkedAt,message:"Live standings are not available."};
  try{
    const info=await query<{id:string;phases:OfficialPhase[]}>("get_event_info",{event_id:5});
    if(String(info.id)!=="5"||!Array.isArray(info.phases))throw new Error("Wrong official event");
    for(const name of ["Grand Finals","Survival Stage"]){
      const phase=info.phases.find(p=>p.name===name);if(!phase)continue;
      const rows=await query<OfficialRank[]>("get_event_team_rank",{event_id:5,phase_id:Number(phase.id),days:0,num:0});
      if(!Array.isArray(rows))throw new Error("Invalid standings response");
      if(!rows.length)continue;
      return normalizeOfficialPmgo((await ongoingEventRecords()).find(e=>e.id==="pmgo-2026-s2")!,phase,rows,teamIds,new Date().toISOString());
    }
    return {state:"connected",checkedAt,message:"The official event source has not published standings yet."};
  }catch{return {state:"unavailable",checkedAt,message:"Official standings could not be refreshed. Please check again shortly."};}
}

const cachedOfficialFeed=unstable_cache(importOfficialPmgoFeed,["pmgo-official-import-v2"],{revalidate:60});
export async function getOfficialPmgoFeed():Promise<PubgmOfficialFeed> {
  if(process.env.NODE_ENV==="development"){
    const repository=(await import("./studio-server")).studioRepository();
    if((await repository?.deletedEventIds())?.includes("pmgo-2026-s2"))return {state:"unavailable",checkedAt:new Date().toISOString(),message:"This event is not available."};
  }
  if(process.env.NODE_ENV!=="development")return {state:"unavailable",checkedAt:new Date().toISOString(),message:"Live standings are not available."};
  return cachedOfficialFeed();
}
