import { steamGameCategory } from "@/lib/dev/steam-game-category";
import { profileGameCatalog, type LibraryGame } from "@/components/account/profile-design/profile-games-model";

type SteamItem = { id: number; name: string; type: string; tiny_image: string };
type SteamTags = { appid: number; tags?: { tagid: number }[] };
type SteamDetails = { type: string; name: string; is_free: boolean; header_image: string; short_description?: string; genres?: { description: string }[] };

export async function searchSteamGames(query: string) {
  if (query.length < 2) return Response.json({ games: [] });
  try {
    const response = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Search unavailable");
    const result = await response.json() as { items?: SteamItem[] };
    const items = (result.items ?? []).filter(item => item.type === "app").slice(0, 12);
    let tags = new Map<number, { tagid: number }[]>();
    if (items.length) {
      try {
        const input = { ids: items.map(item => ({ appid: item.id })), context: { language: "english", country_code: "US" }, data_request: { include_tag_count: 20 } };
        const tagResponse = await fetch("https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=" + encodeURIComponent(JSON.stringify(input)), { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
        if (tagResponse.ok) {
          const data = await tagResponse.json() as { response?: { store_items?: SteamTags[] } };
          tags = new Map((data.response?.store_items ?? []).map(item => [item.appid, item.tags ?? []]));
        }
      } catch { /* Publisher genres still provide an automatic category if tags are unavailable. */ }
    }
    const games = await Promise.allSettled(items.map(async item => {
      const detailsResponse = await fetch(`https://store.steampowered.com/api/appdetails?appids=${item.id}&l=english`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
      if (!detailsResponse.ok) return null;
      const details = await detailsResponse.json() as Record<string, { success: boolean; data?: SteamDetails }>;
      const data = details[item.id]?.data;
      if (!details[item.id]?.success || data?.type !== "game") return null;
      const genre = data.genres?.map(genre => genre.description).join(" · ") || "Game";
      const known = profileGameCatalog.find(game => game.storeUrl === `https://store.steampowered.com/app/${item.id}/`);
      const category = known?.category ?? steamGameCategory(tags.get(item.id) ?? [], data.genres?.map(genre => genre.description) ?? []);
      return { id: known?.id ?? `steam-${item.id}`, name: data.name, category, genre, description: (data.short_description ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").split(/\s+/).slice(0, 22).join(" "), art: data.header_image, icon: known?.icon ?? `https://cdn.cloudflare.steamstatic.com/steam/apps/${item.id}/capsule_184x69.jpg`, ranked: known?.ranked ?? false, rankSystem: known?.rankSystem ?? (category === "FPS" ? "steam-unranked" : ""), provider: "steam", storeUrl: `https://store.steampowered.com/app/${item.id}/`, isFree: data.is_free } satisfies LibraryGame;
    }));
    return Response.json({ games: games.flatMap(result => result.status === "fulfilled" && result.value ? [result.value] : []) });
  } catch {
    return Response.json({ games: [], error: "Game search is unavailable. Try again." }, { status: 502 });
  }
}
