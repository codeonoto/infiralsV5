import type { ProfilePreview } from "./profile-safe-preview";
import { resolvePosterLayout } from "../../../lib/member-profile/poster-layout.mjs";
export const posterWidth = 2700, posterHeight = 3600;
export const posterSceneWidth = 900, posterSceneHeight = 1200;
export type ProfilePoster = Pick<ProfilePreview, "username" | "displayName" | "bio" | "pronouns" | "location" | "avatarURL" | "appearance" | "connections" | "favourites" | "progress" | "gameActivities" | "spotify"> & {
  characterURL?: string;
  posterLayout?: ProfilePreview["posterLayout"];
};
export type PosterMusicMetadata = {
  title: string;
  artist: string;
  artwork?: string | null;
  provider: string;
};
/** Explicit allowlist: never copy a complete owner DTO into the export tree. */
export function profilePosterSnapshot(value: ProfilePreview, characterURL?: string): ProfilePoster {
  return {
    username: value.username, displayName: value.displayName, bio: value.bio, pronouns: value.pronouns, location: value.location, avatarURL: value.avatarURL, appearance: { start: value.appearance.start, end: value.appearance.end, text: value.appearance.text, mode: value.appearance.mode }, characterURL,
    posterLayout: resolvePosterLayout(value.posterLayout),
    connections: value.connections.map(({ provider, label, url, displayName, verified, count, countSource, subscriberCountHidden }) => ({ provider, label, url, displayName, verified, count, countSource, subscriberCountHidden })),
    favourites: value.favourites.slice(0, 6).map(({ gameId, title, category, categories, hours, completion, rank, source, icon, art, rankSystem, libraryGroup, platformOverride, mobile }) => ({ gameId, title, category, categories, hours, completion, rank, source, icon, art, rankSystem, libraryGroup, platformOverride, mobile })),
    progress: value.progress ? { xp: value.progress.xp, level: value.progress.level, fill: value.progress.fill, remaining: value.progress.remaining, unlocked: value.progress.unlocked, achievementTotal: value.progress.achievementTotal } : undefined,
    gameActivities: { available: value.gameActivities.available, records: value.gameActivities.records?.map(({ gameId, title, category, categories, hours, completion, rank, icon, art, rankSystem, libraryGroup, platformOverride, mobile }) => ({ gameId, title, category, categories, hours, completion, rank, icon, art, rankSystem, libraryGroup, platformOverride, mobile })) },
    spotify: value.spotify ? { kind: value.spotify.kind, id: value.spotify.id } : null,
  };
}
/** Protected images never enter the capture library's resource cache. */
export async function posterArtwork(src: string, signal: AbortSignal): Promise<string> {
  const url = new URL(src, window.location.origin);
  if (url.protocol === "data:")
    return src;
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("This artwork cannot be exported.");
  const publicCDN = /^(cdn2?\.steamgriddb\.com|c1?\.saavncdn\.com|i[12]\.sndcdn\.com|media\.rawg\.io|images\.igdb\.com|shared\.steamstatic\.com|cdn\.(akamai|cloudflare)\.steamstatic\.com)$/.test(url.hostname);
  const target = publicCDN ? new URL(`/api/profile-poster/artwork?src=${encodeURIComponent(url.href)}`, window.location.origin) : url;
  let response: Response;
  try { response = await fetch(target, { signal, mode: "cors", credentials: target.origin === window.location.origin ? "same-origin" : "omit", cache: "no-store" }); }
  catch { signal.throwIfAborted(); throw new Error("Profile artwork could not be loaded. Try again."); }
  if (!response.ok)
    throw new Error("Profile artwork could not be loaded. Try again.");
  const blob = await response.blob();
  signal.throwIfAborted();
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Profile artwork could not be read.")); reader.readAsDataURL(blob); });
}
/** Capture only the dedicated poster, including the actual visitor widgets. */
export function fitPosterTitle(node: HTMLElement) {
  const title = node.querySelector<HTMLElement>("[data-poster-title]");
  if (!title) return;
  let size = 142;
  title.style.fontSize = `${size}px`;
  while (size > 28 && (title.scrollWidth > title.clientWidth || title.scrollHeight > title.clientHeight)) {
    size -= 2;
    title.style.fontSize = `${size}px`;
  }
}
export async function renderProfilePoster(node: HTMLElement, signal: AbortSignal): Promise<Blob> {
  const { toBlob, getFontEmbedCSS } = await import("html-to-image");
  await document.fonts.ready;
  signal.throwIfAborted();
  fitPosterTitle(node);
  const assets = new Map<string, Promise<string>>();
  await Promise.all(Array.from(node.querySelectorAll("img")).map(async (image) => {
    const src = image.getAttribute("src");
    if (!src)
      return;
    if (!assets.has(src))
      assets.set(src, posterArtwork(src, signal));
    const data = await assets.get(src)!;
    signal.throwIfAborted();
    image.loading = "eager";
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
    image.src = data;
    await image.decode();
  }));
  signal.throwIfAborted();
  // SVG paint properties are not all present in an HTML element's computed
  // property list. Pin them explicitly before the DOM capture clones the SVG.
  for (const shape of node.querySelectorAll<SVGElement>("svg,svg path,svg circle,svg polygon,svg polyline,svg line,svg rect,svg text,svg g")) {
    const paint = getComputedStyle(shape);
    for (const key of ["fill", "stroke", "stroke-width", "fill-opacity", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "paint-order", "color"]) {
      const value = paint.getPropertyValue(key).replace(/url\(["']?[^#)]*#([^"')]+)["']?\)/g, "url(#$1)");
      if (value) { shape.setAttribute(key, value); shape.style.setProperty(key, value); }
    }
  }
  // Preserve every source: the capture library's preferred-format filter can
  // drop single-source font faces. Embed before cloning so fonts used only in
  // this offscreen scene are included too.
  const fontEmbedCSS = await getFontEmbedCSS(node, { fetchRequestInit: { signal, credentials: "same-origin", cache: "no-store" } });
  signal.throwIfAborted();
  const blob = await toBlob(node, { width: posterSceneWidth, height: posterSceneHeight, pixelRatio: 3, fontEmbedCSS, cacheBust: false, includeQueryParams: true, fetchRequestInit: { signal, credentials: "same-origin", cache: "no-store" }, style: { margin: "0", transform: "none" }, onImageErrorHandler: () => { throw new Error("A profile image could not be exported. Try again."); } });
  signal.throwIfAborted();
  if (!blob)
    throw new Error("The profile image could not be created. Try again.");
  return blob;
}

