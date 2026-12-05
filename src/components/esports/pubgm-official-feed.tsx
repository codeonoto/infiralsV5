"use client";

import type { PubgmOfficialFeed } from "@/lib/esports/types";
import { feedCheckpointForDisplay,feedLiveBadgeEventId,visibleFeedEventId } from "@/lib/esports/live-status";
import { BgmiShowdown } from "./bgmi-showdown";
import live from "./bgmi-live-feed.module.css";


export function PubgmOfficialFeedCard({feed,preview=false}:{feed:PubgmOfficialFeed;preview?:boolean}) {
  if((!preview&&!visibleFeedEventId(feed))||!feed.checkpoint)return null;
  const liveMatch=feedLiveBadgeEventId(feed);
  const checkpoint=feedCheckpointForDisplay(feed)!;
  return <section className={live.page} aria-label={preview?"Live Feed preview":"Live Feed"}>{preview&&!visibleFeedEventId(feed)&&<p>Draft hidden</p>}<BgmiShowdown key={`${checkpoint.id}:${checkpoint.provider?.stageId}`} data={checkpoint} game="pubgm" view="live" liveBadge={Boolean(liveMatch)}/></section>;
}
