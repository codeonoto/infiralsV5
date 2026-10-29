import { readFile } from "node:fs/promises";
import path from "node:path";
import { newsMediaAssets } from "@/content/editorial/news-media";
import { teamLogos } from "@/content/editorial/team-logos";
import { coverAssets } from "@/content/editorial/covers";
import { articleIllustrations } from "@/content/editorial/illustrations";

const files = new Map([
  ["hero-desktop", "hero-desktop.webp"],
  ["hero-mobile", "hero-mobile.webp"],
  ["trail", "trail.webp"],
]);

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };
  if (process.env.NODE_ENV !== "development" || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host") ?? "")) {
    return new Response(null, { status: 404, headers });
  }
  const asset = (await params).asset;
  const illustration = articleIllustrations.find(item => item.asset === asset);
  const cover = coverAssets.find(cover => cover.asset === asset);
  const team = teamLogos.find(team => "team-" + team.id === asset);
  const newsMedia = newsMediaAssets.find(media => media.asset === asset);
  const file = illustration?.file ?? newsMedia?.file ?? cover?.file ?? (team ? team.id + ".webp" : files.get(asset));
  if (!file) return new Response(null, { status: 404, headers });
  const relativeFile = illustration ? file.slice("assets/".length)
    : path.join(newsMedia ? "content/news-media" : cover ? "content/article-covers" : team ? "content/team-logos" : "content/c1-guide", file);
  const bytes = await readFile(path.join(process.cwd(), "assets", relativeFile));
  return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" } });
}
