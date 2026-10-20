import { JioSaavnError, getJioSaavnSelection, searchJioSaavn } from "@/lib/member-profile/jiosaavn.mjs";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const params=new URL(request.url).searchParams;
  try {
    if(params.has("type") && params.get("type")!=="track")return Response.json({error:"SONGS_ONLY"},{status:400});
    const result=params.has("id")?await getJioSaavnSelection(params.get("kind")??"jiosaavn_track",params.get("id")??""):await searchJioSaavn(params.get("q")??"","track");
    return Response.json({data:result},{headers:{"Cache-Control":"public, max-age=15, s-maxage=30"}});
  } catch(error) {
    return Response.json({error:error instanceof JioSaavnError?error.message:"UNAVAILABLE"},{status:error instanceof JioSaavnError?error.status:502,headers:{"Cache-Control":"no-store",...(error instanceof JioSaavnError && error.retryAfter ? {"Retry-After":String(error.retryAfter)} : {})}});
  }
}
