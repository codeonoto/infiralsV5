import { studioLiveState } from "@/lib/esports/studio-server";
import type { GameId } from "@/lib/esports/types";
import { getOfficialPmgoFeed } from "@/lib/esports/pubgm-official";
import { combineStudioFeeds } from "@/lib/esports/studio-live-feed";
import {competitionLiveState} from '@/lib/esports/automation-server';
export async function GET(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
  if(process.env.NODE_ENV!=="development"?process.env.ESPORTS_STUDIO_ENABLED!=="true":!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host")??""))return new Response(null,{status:404,headers});
  const game=new URL(request.url).searchParams.get("game");
  if(!["bgmi","pubgm","ffmax","pubg","valorant","cs2","codm"].includes(game??""))return Response.json({error:"Unsupported game."},{status:400,headers});
  const automation=await competitionLiveState(game as GameId);
  const records=(["bgmi","pubgm","ffmax"].includes(game!)?await studioLiveState(game as GameId):[]).filter(r=>!automation.managedIds.includes(r.id));
  const feed=combineStudioFeeds(records)??(game==="pubgm"&&!automation.managedIds.includes('pmgo-2026-s2')?await getOfficialPmgoFeed():{state:"unavailable",checkedAt:new Date().toISOString(),message:"No match is confirmed live."});
  // A signature allows open event pages to refresh only after a publication.
  return Response.json({...feed,competitionFeeds:automation.feeds,publication:records.map(r=>r.id+":"+r.at).join("|")+"|automation:"+automation.publication},{headers});
}
