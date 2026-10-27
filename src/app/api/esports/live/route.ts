import { studioLiveState } from "@/lib/esports/studio-server";
import type { GameId } from "@/lib/esports/types";
import { getOfficialPmgoFeed } from "@/lib/esports/pubgm-official";
import { combineStudioFeeds } from "@/lib/esports/studio-live-feed";
export async function GET(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
  if(process.env.NODE_ENV!=="development"?process.env.ESPORTS_STUDIO_ENABLED!=="true":!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host")??""))return new Response(null,{status:404,headers});
  const game=new URL(request.url).searchParams.get("game");
  if(!["bgmi","pubgm","ffmax"].includes(game??""))return Response.json({error:"Unsupported game."},{status:400,headers});
  const records=await studioLiveState(game as GameId);
  const feed=combineStudioFeeds(records)??(game==="pubgm"?await getOfficialPmgoFeed():{state:"unavailable",checkedAt:new Date().toISOString(),message:"No match is confirmed live."});
  // A signature allows open event pages to refresh only after a publication.
  return Response.json({...feed,publication:records.map(r=>r.id+":"+r.at).join("|")},{headers});
}
