import { getJioSaavnSelection } from "@/lib/member-profile/jiosaavn.mjs";
import { validMusic } from "@/lib/member-profile/music.mjs";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") ?? "", id = params.get("id") ?? "";
  if (!validMusic({ kind, id }) || !/^(jiosaavn|soundcloud)_/.test(kind)) return Response.json({ error: "INVALID_SELECTION" }, { status: 400 });
  try {
    let metadata;
    if (kind.startsWith("jiosaavn_")) {
      const track = (await getJioSaavnSelection(kind, id)).tracks[0];
      if (!track) throw new Error("MUSIC_UNAVAILABLE");
      metadata = { title: track.title, artist: track.artist, artwork: track.artwork, provider: "JioSaavn" };
    } else {
      const endpoint = new URL("https://soundcloud.com/oembed");
      endpoint.searchParams.set("format", "json");
      endpoint.searchParams.set("url", `https://soundcloud.com/${id}`);
      const response = await fetch(endpoint, { redirect: "error", credentials: "omit", signal: AbortSignal.timeout(12000), next: { revalidate: 180 } });
      if (!response.ok) throw new Error("MUSIC_UNAVAILABLE");
      if (Number(response.headers.get("content-length")) > 65536 || !response.body) throw new Error("MUSIC_UNAVAILABLE");
      const reader = response.body.getReader(), parts: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 65536) throw new Error("MUSIC_UNAVAILABLE");
          parts.push(value);
        }
      } finally { await reader.cancel().catch(() => {}); }
      const body = Buffer.concat(parts).toString("utf8");
      const data = JSON.parse(body) as { title?: string; author_name?: string; thumbnail_url?: string };
      const cover = data.thumbnail_url ? new URL(data.thumbnail_url) : null;
      if (!data.title) throw new Error("MUSIC_UNAVAILABLE");
      metadata = { title: String(data.title).slice(0, 300), artist: String(data.author_name ?? "").slice(0, 300), artwork: cover?.protocol === "https:" && ["i1.sndcdn.com", "i2.sndcdn.com"].includes(cover.hostname) ? cover.href : null, provider: "SoundCloud" };
    }
    return Response.json({ metadata }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=180" } });
  } catch {
    return Response.json({ error: "MUSIC_UNAVAILABLE" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
