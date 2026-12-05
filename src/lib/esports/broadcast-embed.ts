import { youtubeVideoId } from "./youtube";

export function broadcastEmbed(value: string, autoplay = false, startSeconds?: number) {
  const videoId = youtubeVideoId(value);
  if (videoId) {
    return {
      provider: "YouTube",
      src: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=${Number(autoplay)}&playsinline=1&rel=0${Number.isInteger(startSeconds) && startSeconds! > 0 ? `&start=${startSeconds}` : ""}`,
    };
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const channel = url.pathname.match(/^\/([a-z0-9_-]{1,60})\/?$/i)?.[1];
    if (!["kick.com", "www.kick.com"].includes(url.hostname) || !channel) return null;
    return {
      provider: "Kick",
      src: `https://player.kick.com/${channel}?autoplay=${autoplay}&muted=false`,
    };
  } catch {
    return null;
  }
}

export function broadcastWatchUrl(value: string, startSeconds?: number) {
  const videoId = youtubeVideoId(value);
  return videoId && Number.isInteger(startSeconds) && startSeconds! > 0
    ? `https://www.youtube.com/watch?v=${videoId}&t=${startSeconds}s` : value;
}
