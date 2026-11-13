import { formatEsportsDateTime } from "@/lib/esports/date-time";
import type { BmsdMatch,PubgmOfficialFeed, ScheduledEsportsEvent } from "./types";

export const liveEvidenceMaxAge=90000;

/** Manual stage visibility is independent of the short-lived match LIVE badge. */
export function visibleFeedEventId(feed:PubgmOfficialFeed|undefined,now=Date.now()):string|undefined {
  const stage=feed?.stageFeed;
  if(stage){
    if(!feed.checkpoint||stage.enabled!==true||stage.eventStatus!=="ongoing"||feed.checkpoint.provider?.name!=="INFIRALS Esports Studio"||stage.eventId!==feed.checkpoint.id||stage.stageId!==feed.checkpoint.provider.stageId)return;
    return stage.eventId;
  }
  return verifiedLiveEventId(feed,now);
}

/** Editors control the event badge independently of match-level LIVE evidence. */
export function feedLiveBadgeEventId(feed:PubgmOfficialFeed|undefined,now=Date.now()):string|undefined {
  if(feed?.stageFeed)return feed.stageFeed.showLiveBadge===true?visibleFeedEventId(feed,now):undefined;
  return verifiedLiveEventId(feed,now);
}

export function feedEntries(feed:PubgmOfficialFeed|undefined):PubgmOfficialFeed[] {
  const entries=[feed,...(feed?.otherLiveFeeds??[]),...(feed?.otherStageFeeds??[])].filter((entry):entry is PubgmOfficialFeed=>Boolean(entry));
  return entries.filter((entry,index)=>!entries.slice(0,index).some(previous=>previous.checkpoint?.id&&previous.checkpoint.id===entry.checkpoint?.id));
}

export function feedCheckpointForDisplay(feed:PubgmOfficialFeed,now=Date.now()) {
  if(!feed.checkpoint||verifiedLiveEventId(feed,now))return feed.checkpoint;
  const pending=(matches:BmsdMatch[])=>matches.map(match=>match.status==="Live"?{...match,status:"Pending" as const}:match);
  return {...feed.checkpoint,matches:pending(feed.checkpoint.matches),pastDays:feed.checkpoint.pastDays?.map(day=>({...day,matches:pending(day.matches)}))};
}

/** Keep already-published results during a refresh failure, but clear every LIVE claim. */
export function unavailableStageSnapshot(feed:PubgmOfficialFeed|undefined,at:string):PubgmOfficialFeed {
  const stages=feedEntries(feed).filter(entry=>entry.stageFeed&&visibleFeedEventId(entry,Date.parse(at)));
  const unavailable=(entry:PubgmOfficialFeed):PubgmOfficialFeed=>({...entry,state:"unavailable",checkedAt:at,liveMatch:undefined,otherLiveFeeds:undefined,otherStageFeeds:undefined,message:"Live match status could not be verified."});
  const competitionFeeds=(feed?.competitionFeeds??[]).map(r=>({...r,published:{...r.published,liveUntil:null,lifecycle:{...r.published.lifecycle,matchLive:false}}}));
  return stages.length?{...unavailable(stages[0]),competitionFeeds,otherStageFeeds:stages.slice(1).map(unavailable)}:{state:"unavailable",checkedAt:at,competitionFeeds,lastImportedAt:feed?.lastImportedAt,message:"Live match status could not be verified."};
}

/** Event dates, published scores and a playing broadcast do not prove a match is live. */
export function verifiedLiveEventId(feed:PubgmOfficialFeed|undefined,now=Date.now()):string|undefined {
  const match=feed?.liveMatch;
  if(feed?.state!=="connected"||!feed.checkpoint||!match||match.status!=="live"||!match.matchId||!match.source)return;
  const age=now-Date.parse(match.observedAt);
  if(match.source==="INFIRALS Esports Studio"){
    const expiry=Date.parse(match.expiresAt??"");
    if(!Number.isFinite(age)||age<0||!Number.isFinite(expiry)||expiry<=now||expiry-Date.parse(match.observedAt)>15*60*1000||match.stageId!==feed.checkpoint.provider?.stageId||feed.checkpoint.id!==match.eventId)return;
    return match.eventId;
  }
  if(!Number.isFinite(age)||age<0||age>liveEvidenceMaxAge)return;
  if(match.eventId!=="pmgo-2026-s2"||match.stageId!==feed.checkpoint.provider?.stageId)return;
  return match.eventId;
}

export function eventDetailSection(event:Pick<ScheduledEsportsEvent,"status"|"id">) {
  return `${event.status==="Ongoing"?"ongoing":"events"}/${event.id}`;
}

export function eventImportTime(value?:string) {
  if(!value||!Number.isFinite(Date.parse(value)))return "Not recorded";
  return formatEsportsDateTime(new Date(value));
}
