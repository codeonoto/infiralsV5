import {profileDesignAvailable} from "@/lib/dev/profile-design-access.mjs";
import {readRequestText} from "@/lib/security/request-body.mjs";
import {enrichGameArtwork,knownArtworkGames} from "@/lib/member-profile/game-artwork.mjs";

export async function POST(request:Request){
  if(!profileDesignAvailable(request.headers.get('host')))return new Response(null,{status:404});
  const origin=request.headers.get('origin');
  try { if(!origin||new URL(origin).host!==request.headers.get('host'))return new Response(null,{status:403}); }
  catch { return new Response(null,{status:403}); }
  const input=await readRequestText(request,4096).then(JSON.parse).catch(()=>null);
  if(!Array.isArray(input?.gameIds)||input.gameIds.length>8||input.gameIds.some((id:unknown)=>typeof id!=='string'||id.length>160))return new Response(null,{status:400});
  return Response.json({games:await enrichGameArtwork(knownArtworkGames(input.gameIds),{key:process.env.STEAMGRIDDB_API_KEY})});
}
