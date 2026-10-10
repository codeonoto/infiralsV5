import { mkdir, writeFile } from "node:fs/promises";
const directory = new URL("../public/assets/esports/games/", import.meta.url);
await mkdir(directory, { recursive: true });
const sources = {
  "minecraft.svg": "https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/logos/Global-Header_MCCB-Logo_300x51.svg",
  "counter-strike.png": "https://cdn.cloudflare.steamstatic.com/steam/apps/730/logo.png",
  "pubg.png": "https://cdn.cloudflare.steamstatic.com/steam/apps/578080/logo.png",
  "rainbow-six.png": "https://cdn.cloudflare.steamstatic.com/steam/apps/359550/logo.png",
  "ea-fc.svg": "https://drop-assets.ea.com/images/W7jZ4vGojPtXKtHG0UAQQ/5e4c25d06e2346d2ef1f0db4e130b812/ea-primary-fc-logo-hero-med.svg",
  "bgmi.png": "https://battlegroundmobileindia.com/common/img/common/logo.png",
  "cod-mobile.webp": "https://imgs.callofduty.com/content/dam/atvi/callofduty/cod-touchui/mobile/common/COD_Mobile_Logo_New_2025.webp",
  "free-fire.png": "https://cdn.wildflamestudio.com/common/web_event/official2/dist/client/img/full_logo.969f536.png",
  "valorant-original.zip": "https://www.riotgames.com/darkroom/original/529d413f0d04b52fa43ac4e0afae762a:5079209ca6c46089fe07ff56ed1cf3d1/valorant-logos.zip",
};
const completed = {};
await Promise.all(Object.entries(sources).map(async ([name, url]) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const target = name.endsWith(".zip") ? new URL(`../assets/esports/${name}`, import.meta.url) : new URL(name, directory);
    await writeFile(target, bytes);
    completed[name] = url;
    console.log(name, bytes.length, response.headers.get("content-type"));
  } catch (error) { console.log(name, error.message); }
}));
await writeFile(new URL("../assets/esports/game-logo-sources.json", import.meta.url), JSON.stringify(completed, null, 2) + "\n");
