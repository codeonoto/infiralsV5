import "server-only";
import type { PublicMedia, PublicSource } from "@/lib/content/types";

export const newsMediaAssets = [
  { asset: "news-bmsd-standings", file: "bmsd-standings.webp", width: 1080, height: 1440 },
  { asset: "news-bmic-lineup-v1", file: "bmic-lineup-v1.webp", width: 1122, height: 1402 },
] as const;
export const standingsPostUrl = "https://www.instagram.com/p/DeosFIRE6Of/";
export const bmicVideoUrl = "https://www.instagram.com/p/DerTjuwDIyH/";
export const bmicTeaserSource: PublicSource = {
  id: "kie-bmic-teaser", title: "KRAFTON's official BMIC 2026 teaser", url: bmicVideoUrl,
  publisher: "KRAFTON India Esports", publishedAt: null, accessedAt: "2026-10-19T18:35:51.366Z",
};
export function storyMedia(asset: typeof newsMediaAssets[number]["asset"]): PublicMedia {
  const media = newsMediaAssets.find(media => media.asset === asset)!;
  return { id: media.asset, src: "/dev/content-c1/artwork/" + media.asset, mobileSrc: null, width: media.width, height: media.height, caption: "", credit: "", alt: asset === "news-bmsd-standings" ? "KRAFTON's original BMSD 2026 final standings graphic showing SOUL first with 155 points and all sixteen teams." : "BMIC 2026 lineup reference restyled in cream and terracotta, with sixteen team tiles and 30 October to 1 November 2026, Mumbai." };
}
