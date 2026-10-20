import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";
import { searchGames } from "@/lib/member-profile/game-search";

export async function GET(request: Request) {
  if (!profileDesignAvailable(request.headers.get("host"))) return new Response(null, { status: 404 });
  const url=new URL(request.url);
  return searchGames(url.searchParams.get("q")?.trim().slice(0,80)??"",url.searchParams.get("category")??"all",url.searchParams.get("collection")??"all",Number(url.searchParams.get("page")??1));
}
