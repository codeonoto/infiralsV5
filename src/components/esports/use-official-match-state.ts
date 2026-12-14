"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameId, PubgmOfficialFeed } from "@/lib/esports/types";
import { feedEntries,liveEvidenceMaxAge,unavailableStageSnapshot,verifiedLiveEventId,visibleFeedEventId } from "@/lib/esports/live-status";
import {competitionLifecycle} from '@/lib/esports/automation-lifecycle.mjs';
import type {Competition} from '@/lib/esports/competition';

export function useOfficialMatchState(game:GameId,initial?:PubgmOfficialFeed) {
  const router=useRouter();
  const publication=useRef(initial?.publication??"");
  const liveIdentity=useRef(feedEntries(initial).flatMap(f=>f.liveMatch?[f.liveMatch.eventId+":"+f.liveMatch.matchId]:[]).sort().join("|"));
  const [feed,setFeed]=useState(initial);
  const [loading,setLoading]=useState(!initial);
  const [refreshError,setRefreshError]=useState(false);
  const [now,setNow]=useState(()=>initial?.checkedAt?Date.parse(initial.checkedAt):0);
  useEffect(()=>{
    let current:AbortController|undefined;
    async function refresh(){
      if(document.hidden||current)return;
      current=new AbortController();
      try{
        const response=await fetch(`/api/esports/live?game=${game}`,{signal:AbortSignal.any([current.signal,AbortSignal.timeout(10000)]),cache:"no-store"});
        const result=await response.json() as PubgmOfficialFeed;
        if(!response.ok)throw new Error("Feed unavailable");
        const identity=feedEntries(result).flatMap(f=>f.liveMatch?[f.liveMatch.eventId+":"+f.liveMatch.matchId]:[]).sort().join("|");
        const changed=liveIdentity.current!==identity||(result.publication!==undefined&&publication.current!==result.publication);
        liveIdentity.current=identity;if(result.publication!==undefined)publication.current=result.publication;
        if(changed)router.refresh();
        setFeed(previous=>({...result,lastImportedAt:result.lastImportedAt??previous?.lastImportedAt}));
        setRefreshError(false);
        setNow(Date.now());
      }catch{if(!current.signal.aborted){setFeed(previous=>unavailableStageSnapshot(previous,new Date().toISOString()));setRefreshError(true);setNow(Date.now());}}
      finally{if(!current?.signal.aborted)setLoading(false);current=undefined;}
    }
    void refresh();
    const timer=window.setInterval(refresh,15000);
    const visible=()=>{if(!document.hidden)void refresh();};
    document.addEventListener("visibilitychange",visible);
    return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",visible);current?.abort();};
  },[game,router]);
  useEffect(()=>{
    const expiries=feedEntries(feed).flatMap(f=>{const m=f.liveMatch;if(!m)return [];const expiry=m.source==="INFIRALS Esports Studio"?Date.parse(m.expiresAt??""):Date.parse(m.observedAt)+liveEvidenceMaxAge;return expiry>Date.now()?[expiry]:[];});
    for(const r of feed?.competitionFeeds??[]){
      for(const until of [r.published.liveUntil,r.published.liveFeed?.completedUntil]){
        const expiry=Date.parse(until??'');if(expiry>Date.now())expiries.push(expiry);
      }
    }
    // Refresh the clock even when the endpoint is unavailable so event windows and LIVE leases expire.
    expiries.push(Date.now()+60000);
    if(!expiries.length)return;
    const expires=Math.min(...expiries);
    const delay=Math.max(0,expires-Date.now()+1);
    const timer=window.setTimeout(()=>{setNow(Date.now());router.refresh();},delay);
    return()=>window.clearTimeout(timer);
  },[feed,now,router]);
  const liveFeeds=feedEntries(feed).filter(f=>verifiedLiveEventId(f,now));
  const liveEventIds=liveFeeds.map(f=>f.liveMatch!.eventId);
  const visibleFeeds=feedEntries(feed).filter(f=>visibleFeedEventId(f,now));
  const visibleEventIds=visibleFeeds.map(f=>visibleFeedEventId(f,now)!);
  const competitionFeeds=(feed?.competitionFeeds??[]).map(r=>({...r,published:{...r.published,lifecycle:{...r.published.lifecycle,...competitionLifecycle(r.published,new Date(now).toISOString())} as Competition['lifecycle']}})).filter(r=>r.published.lifecycle?.feedVisible);
  return {feed,loading,refreshError,now,liveFeeds,liveEventIds,liveEventId:liveEventIds[0],visibleFeeds,visibleEventIds,competitionFeeds};
}
