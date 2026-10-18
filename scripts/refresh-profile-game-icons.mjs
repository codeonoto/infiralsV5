import fs from "node:fs/promises";
import sharp from "sharp";

// Metadata is read through SteamCMD's community API; images come from Valve's CDN.
// Extract the largest native shortcut image, without enlarging smaller sources.
async function decodeShortcut(bytes) {
  if (bytes.readUInt16LE(0) !== 0 || bytes.readUInt16LE(2) !== 1) throw new Error("Invalid ICO");
  const entries = Array.from({ length: bytes.readUInt16LE(4) }, (_, i) => {
    const offset = 6 + i * 16;
    return { width: bytes[offset] || 256, height: bytes[offset + 1] || 256, size: bytes.readUInt32LE(offset + 8), offset: bytes.readUInt32LE(offset + 12) };
  }).sort((a, b) => b.width * b.height - a.width * a.height);
  for (const entry of entries) {
    const image = bytes.subarray(entry.offset, entry.offset + entry.size);
    if (image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return sharp(image);
    const header = image.readUInt32LE(0);
    const width = image.readInt32LE(4);
    const height = Math.abs(image.readInt32LE(8)) / 2;
    const depth = image.readUInt16LE(14);
    if (header < 40 || width !== entry.width || height !== entry.height || ![24, 32].includes(depth) || image.readUInt32LE(16) !== 0) continue;
    const stride = Math.ceil(width * depth / 32) * 4;
    const maskStride = Math.ceil(width / 32) * 4;
    if (header + stride * height > image.length) continue;
    const raw = Buffer.alloc(width * height * 4);
    let hasAlpha = false;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const source = header + (height - y - 1) * stride + x * depth / 8;
      const target = (y * width + x) * 4;
      raw[target] = image[source + 2]; raw[target + 1] = image[source + 1]; raw[target + 2] = image[source];
      raw[target + 3] = depth === 32 ? image[source + 3] : 255;
      hasAlpha ||= raw[target + 3] > 0;
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const mask = header + stride * height + (height - y - 1) * maskStride + Math.floor(x / 8);
      const hidden = mask < image.length && (image[mask] & (128 >> (x % 8)));
      const target = (y * width + x) * 4 + 3;
      if (!hasAlpha) raw[target] = 255;
      if (hidden) raw[target] = 0;
    }
    return sharp(raw, { raw: { width, height, channels: 4 } });
  }
  throw new Error("Unsupported shortcut image");
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Asset ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const catalog = JSON.parse(await fs.readFile("src/content/profile-game-catalog.json", "utf8"));
const games = [
  { id: "cyberpunk", appid: 1091500, file: "cyberpunk-icon.webp" },
  { id: "elden", appid: 1245620, file: "elden-ring-icon.webp" },
  { id: "rdr", appid: 1174180, file: "red-dead-icon.webp" },
  { id: "hades", appid: 1145360, file: "hades-icon.webp" },
  ...catalog.map(game => ({ id: game.id, appid: Number(game.storeUrl.match(/app\/(\d+)/)[1]), file: game.icon.split("/").at(-1) })),
];
const sources = [];
for (let i = 0; !process.argv.includes("--riot-only") && i < games.length; i += 3) {
  await Promise.all(games.slice(i, i + 3).map(async game => {
    const metadataUrl = `https://api.steamcmd.net/v1/info/${game.appid}`;
    const response = await fetch(metadataUrl, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Metadata ${response.status}`);
    const data = await response.json();
    const common = data.data?.[game.appid]?.common;
    if (!/^[a-f0-9]{40}$/.test(common?.clienticon ?? "")) throw new Error(`Missing icon: ${game.id}`);
    const source = `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${game.appid}/${common.clienticon}.ico`;
    const image = await decodeShortcut(await download(source));
    const dimensions = await image.metadata();
    await image.webp({ lossless: true }).toFile(`public/assets/profile-design/games/${game.file}`);
    sources.push({ ...game, metadataUrl, source, width: dimensions.width, height: dimensions.height, kind: "official Steam desktop shortcut icon" });
  }));
}
const riotMetadataUrl = "https://clientconfig.rpg.riotgames.com/api/v1/config/public?namespace=keystone.products";
const riotResponse = await fetch(riotMetadataUrl, { signal: AbortSignal.timeout(20000) });
if (!riotResponse.ok) throw new Error(`Riot metadata ${riotResponse.status}`);
const riotMetadata = await riotResponse.json();
const riotSource = riotMetadata["keystone.products.valorant.patchlines.live"]?.platforms?.win?.icon_path;
if (typeof riotSource !== "string" || new URL(riotSource).hostname !== "valorant.secure.dyn.riotcdn.net") throw new Error("Missing Riot icon");
const riotImage = await decodeShortcut(await download(riotSource));
const riotDimensions = await riotImage.metadata();
await riotImage.webp({ lossless: true }).toFile("public/assets/profile-design/games/valorant-icon.webp");
if (process.argv.includes("--riot-only")) {
  const previous = JSON.parse(await fs.readFile("assets/profile-design/game-shortcut-icon-sources.json", "utf8"));
  sources.push(...previous.icons.filter(icon => icon.id !== "valorant"));
}
sources.push({ id: "valorant", file: "valorant-icon.webp", metadataUrl: riotMetadataUrl, source: riotSource, width: riotDimensions.width, height: riotDimensions.height, kind: "official Riot Windows shortcut icon" });
await fs.writeFile("assets/profile-design/game-shortcut-icon-sources.json", JSON.stringify({ fetchedAt: new Date().toISOString(), note: "Native largest ICO frame; no upscaling. SteamCMD metadata service is community-operated; Steam artwork is supplied by publishers through Valve's CDN. VALORANT icon is from Riot's own launcher configuration and CDN.", icons: sources.sort((a, b) => a.id.localeCompare(b.id)) }, null, 2));
console.log(JSON.stringify(sources.map(({ id, width, height }) => ({ id, width, height }))));
