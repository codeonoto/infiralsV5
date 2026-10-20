import { gameRanks, profileGameCatalog } from "@/components/account/profile-design/profile-games-model";
import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";

export async function GET(request: Request) {
  if (!profileDesignAvailable(request.headers.get("host"))) return new Response(null, { status: 404 });
  const system = new URL(request.url).searchParams.get("system");
  const icons: Record<string, string> = {};
  if (system === "cs2") {
    const game = profileGameCatalog.find(game => game.id === "cs2")!;
    gameRanks(game).forEach((rank, index) => { icons[rank.name] = `https://csst.at/assets/images/skillgroups/skillgroup${index}.svg`; });
  } else if (system === "apex") {
    ["Rookie", "Bronze", "Silver", "Gold", "Platinum", "Diamond"].forEach(rank => { icons[rank] = `https://api.mozambiquehe.re/assets/ranks/${rank.toLowerCase()}4.png`; });
    icons.Master = "https://api.mozambiquehe.re/assets/ranks/master.png";
  } else if (system === "valorant") {
    try {
      const response = await fetch("https://valorant-api.com/v1/competitivetiers?language=en-US", { next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("Rank source unavailable");
      const result = await response.json() as { data: { tiers: { tierName: string; largeIcon: string | null }[] }[] };
      const current = [...result.data].reverse().find(item => item.tiers.some(tier => tier.tierName === "ASCENDANT 1"));
      current?.tiers.forEach(tier => { if (tier.largeIcon) icons[tier.tierName.toLowerCase()] = tier.largeIcon; });
    } catch {
      return Response.json({ icons: {}, available: false }, { status: 502 });
    }
  }
  return Response.json({ icons, available: Object.keys(icons).length > 0 });
}
