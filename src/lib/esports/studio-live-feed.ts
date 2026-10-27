import type { StudioDocument } from "./studio-model";
import type { PubgmOfficialFeed } from "./types";
import { verifiedLiveEventId,visibleFeedEventId } from "./live-status";

export function studioFeedEnabled(d:StudioDocument) {
  return d.status==="ongoing"&&d.liveFeed?.enabled===true&&Boolean(d.event.archive?.stages.some(stage=>stage.id===d.liveFeed?.stageId));
}

export function studioFeedBadgeEnabled(d:StudioDocument) {
  return studioFeedEnabled(d)&&d.liveFeed?.showLiveBadge===true;
}

/** Completion wins over any saved/editor-supplied visibility preference. */
export function normalizeStudioLiveFeed(d:StudioDocument) {
  if(d&&typeof d==="object"&&d.status!=="ongoing"&&d.liveFeed&&typeof d.liveFeed==="object"&&!Array.isArray(d.liveFeed)){if(d.liveFeed.enabled===true)d.liveFeed.enabled=false;if(d.liveFeed.showLiveBadge===true)d.liveFeed.showLiveBadge=false;}
}

export function studioFeedStage(d:StudioDocument) {
  return studioFeedEnabled(d)&&d.event.archive?.stages.some(s=>s.id===d.liveFeed?.stageId)?d.liveFeed!.stageId:d.stageId;
}

/** All entries are public projections; private documents never enter this envelope. */
export function combineStudioFeeds(records:{id:string;at:string;feed:PubgmOfficialFeed}[],now=Date.now()):PubgmOfficialFeed|undefined {
  const visible=records.filter(r=>visibleFeedEventId(r.feed,now));
  const live=records.filter(r=>verifiedLiveEventId(r.feed,now));
  const primary=visible[0]??live[0]??records[0];
  if(!primary)return;
  return {...primary.feed,
    otherLiveFeeds:live.filter(r=>r.id!==primary.id).map(r=>r.feed),
    otherStageFeeds:visible.filter(r=>r.id!==primary.id&&!live.some(l=>l.id===r.id)).map(r=>r.feed),
    publication:records.map(r=>r.id+":"+r.at).join("|")};
}
