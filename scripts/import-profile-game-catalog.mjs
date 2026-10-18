import fs from "node:fs/promises";
import sharp from "sharp";

const seeds = [
  ["cs2", 730, "FPS", "cs2"], ["apex", 1172470, "FPS", "apex"], ["overwatch", 2357570, "FPS", "overwatch"], ["destiny", 1085660, "FPS", "destiny"], ["rainbow-six", 359550, "FPS", "generic"], ["halo", 1240440, "FPS", "generic"], ["the-finals", 2073850, "FPS", "generic"],
  ["dota2", 570, "MOBA", "dota"], ["warframe", 230410, "AAA", ""], ["stardew", 413150, "Arcade", ""], ["dead-cells", 588650, "Arcade", ""], ["sekiro", 814380, "Souls", ""], ["dark-souls-3", 374320, "Souls", ""], ["skyrim", 489830, "AAA", ""], ["witcher-3", 292030, "AAA", ""], ["god-of-war", 1593500, "AAA", ""], ["terraria", 105600, "Arcade", ""], ["hollow-knight", 367520, "Arcade", ""], ["no-mans-sky", 275850, "AAA", ""],
];
const input = { ids: seeds.map(([, appid]) => ({ appid })), context: { language: "english", country_code: "IN" }, data_request: { include_assets: true } };
const response = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
if (!response.ok) throw new Error(`Steam catalog ${response.status}`);
const data = await response.json();
const catalog = [];
await fs.mkdir("public/assets/profile-design/games", { recursive: true });
for (const [id, appid, category, rankSystem] of seeds) {
  const item = data.response.store_items.find(entry => entry.appid === appid);
  if (!item?.assets?.community_icon) continue;
  const iconSource = `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${appid}/${item.assets.community_icon}.jpg`;
  const iconResponse = await fetch(iconSource);
  if (!iconResponse.ok) continue;
  await sharp(Buffer.from(await iconResponse.arrayBuffer())).resize(160, 160).webp({ quality: 90 }).toFile(`public/assets/profile-design/games/${id}-icon.webp`);
  catalog.push({ id, name: item.name, genre: category, category, description: "", art: `/assets/profile-design/games/${id}-icon.webp`, icon: `/assets/profile-design/games/${id}-icon.webp`, ranked: Boolean(rankSystem), rankSystem, provider: "steam", storeUrl: `https://store.steampowered.com/app/${appid}/`, isFree: Boolean(item.is_free), source: iconSource });
}
const rankResponse = await fetch("https://valorant-api.com/v1/competitivetiers");
const rankData = await rankResponse.json();
const rankTiers = rankData.data.at(-1).tiers.filter(item => item.largeIcon && !["Unused1", "Unused2"].includes(item.tierName));
await fs.mkdir("public/assets/profile-design/ranks", { recursive: true });
const ranks = [];
for (const tier of rankTiers) {
  const imageResponse = await fetch(tier.largeIcon);
  if (!imageResponse.ok) continue;
  const filename = `valorant-${tier.tier}.webp`;
  await sharp(Buffer.from(await imageResponse.arrayBuffer())).resize(80, 80).webp({ quality: 92 }).toFile(`public/assets/profile-design/ranks/${filename}`);
  ranks.push({ name: tier.tierName.toLowerCase().replace(/\b\w/g, char => char.toUpperCase()), level: tier.tier, icon: `/assets/profile-design/ranks/${filename}` });
}
await fs.writeFile("src/content/profile-game-catalog.json", JSON.stringify(catalog.map(({ source, ...item }) => item), null, 2));
await fs.writeFile("src/content/profile-valorant-ranks.json", JSON.stringify(ranks, null, 2));
await fs.writeFile("assets/profile-design/game-catalog-sources.json", JSON.stringify({ catalog, rankSource: "https://valorant-api.com/v1/competitivetiers", note: "Store download/purchase actions follow Steam is_free metadata. No prices or purchase flow are implemented." }, null, 2));
console.log(JSON.stringify({ games: catalog.length, freeGames: catalog.filter(item => item.isFree).map(item => item.name), valorantRanks: ranks.length }));
