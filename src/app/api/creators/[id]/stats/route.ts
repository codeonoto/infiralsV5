import formats from "@/content/creator-upload-formats.json";
import { pageCreators } from "@/content/creators-page";
import { fetchPublicChannelStats, type PublicChannelStats } from "@/lib/youtube-public";

export const runtime = "nodejs";
const pending = new Map<string, Promise<PublicChannelStats>>();
const cache = new Map<string, { expires: number; stats: PublicChannelStats }>();
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const creator = pageCreators.find(item => item.id === id);
  if (!creator) return Response.json({ error: "Unknown creator" }, { status: 404 });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key || !creator.snapshot?.channelId) return Response.json({ live: false });
  try {
    const saved = cache.get(id);
    if (saved && saved.expires > Date.now()) return Response.json(saved.stats);
    let request = pending.get(id);
    if (!request) {
      request = fetchPublicChannelStats(creator.snapshot.channelId, key, formats).then(stats => { cache.set(id, { stats, expires: Date.now() + 3_600_000 }); return stats; }).finally(() => pending.delete(id));
      pending.set(id, request);
    }
    return Response.json(await request);
  } catch {
    // Never serialize upstream URLs, request errors, or credentials.
    return Response.json({ live: false, error: "Channel update temporarily unavailable" }, { status: 502 });
  }
}
