export type PublicChannelStats = { subscribers: string | null; uploads: string | null; views: string; checkedAt: string; live: boolean; highest?: { id: string; title: string; views: string; type: string }; liveUploads: number; catalogComplete: boolean; catalogSize: number };
type Channel = { statistics: { subscriberCount?: string; hiddenSubscriberCount?: boolean; videoCount: string; viewCount: string }; contentDetails: { relatedPlaylists: { uploads: string } } };
type Video = { id: string; snippet: { title: string; liveBroadcastContent: string }; statistics: { viewCount?: string }; liveStreamingDetails?: { actualStartTime?: string } };

// This helper is consumed only by the server route and the local snapshot script.
export async function fetchPublicChannelStats(channelId: string, key: string, formats: Record<string, string> = {}): Promise<PublicChannelStats> {
  async function request<T>(resource: string, params: Record<string, string>): Promise<T> {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
    Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, value));
    url.searchParams.set("key", key);
    const response = await fetch(url, { signal: AbortSignal.timeout(15000), ...{ next: { revalidate: 3600 } } });
    if (!response.ok) throw new Error(`YouTube request failed (${response.status})`);
    return response.json();
  }
  const response = await request<{ items: Channel[] }>("channels", { id: channelId, part: "statistics,contentDetails" });
  const channel = response.items?.[0];
  if (!channel) throw new Error("Channel unavailable");
  const ids: string[] = [];
  let nextPage = "";
  let complete = false;
  for (let page = 0; page < 100; page++) {
    const uploads = await request<{ items: { contentDetails: { videoId: string } }[]; nextPageToken?: string }>("playlistItems", { playlistId: channel.contentDetails.relatedPlaylists.uploads, part: "contentDetails", maxResults: "50", ...(nextPage ? { pageToken: nextPage } : {}) });
    ids.push(...uploads.items.map(item => item.contentDetails.videoId));
    nextPage = uploads.nextPageToken || "";
    if (!nextPage) { complete = true; break; }
  }
  const videos: Video[] = [];
  for (let start = 0; start < ids.length; start += 50) {
    const batch = await request<{ items: Video[] }>("videos", { id: ids.slice(start, start + 50).join(","), part: "statistics,snippet,liveStreamingDetails" });
    videos.push(...batch.items);
  }
  videos.sort((a, b) => Number(b.statistics.viewCount || 0) - Number(a.statistics.viewCount || 0));
  const top = videos[0];
  const isLive = (video: Video) => !!video.liveStreamingDetails?.actualStartTime || video.snippet.liveBroadcastContent === "live";
  return { subscribers: channel.statistics.hiddenSubscriberCount ? null : channel.statistics.subscriberCount || null, uploads: channel.statistics.videoCount, views: channel.statistics.viewCount, checkedAt: new Date().toISOString(), live: true, liveUploads: videos.filter(isLive).length, catalogComplete: complete, catalogSize: videos.length, ...(top ? { highest: { id: top.id, title: top.snippet.title, views: top.statistics.viewCount || "0", type: formats[top.id] || (isLive(top) ? "live" : "video / short") } } : {}) };
}
