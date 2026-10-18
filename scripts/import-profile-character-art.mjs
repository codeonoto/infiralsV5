import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const originalDir = path.join(root, "assets/profile-design/character-originals");
const renderDir = path.join(root, "public/assets/profile-design/characters");
await fs.mkdir(originalDir, { recursive: true });
await fs.mkdir(renderDir, { recursive: true });
await fs.mkdir(path.join(root, "src/content"), { recursive: true });
const catalog = [];
const failures = [];
const candidates = [];
async function request(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response;
}
const agentResponse = await (await request("https://valorant-api.com/v1/agents?isPlayableCharacter=true")).json();
for (const agent of agentResponse.data.filter(item => item.fullPortrait).sort((a, b) => a.displayName.localeCompare(b.displayName))) {
  candidates.push({ id: `valorant-${agent.uuid}`, name: agent.displayName, category: "VALORANT", source: agent.fullPortrait, reference: "https://playvalorant.com/en-us/agents/" });
}
const minecraft = ["Steve", "Alex", "Notch", "jeb_", "Herobrine"];
for (const name of minecraft) candidates.push({ id: `minecraft-${name.toLowerCase()}`, name: name === "jeb_" ? "Jeb" : name, category: "Minecraft", source: `https://mc-heads.net/body/${name}/300`, reference: "https://mc-heads.net/" });
for (const [skin, pose, label] of [["steve", "walk", "walking"], ["steve", "run", "running"], ["steve", "wave", "waving"], ["alex", "run", "running"], ["alex", "point", "pointing"], ["alex", "cheer", "cheering"]]) {
  candidates.push({ id: `minecraft-${skin}-${label}`, name: `${skin === "steve" ? "Steve" : "Alex"} · ${label[0].toUpperCase() + label.slice(1)}`, category: "Minecraft", source: `https://skinrender.dev/render/${skin}/body?size=768&pose=${pose}&frame=0.25`, reference: "https://skinrender.dev/docs/poses/", origin: "Static transparent Minecraft skin pose render" });
}
const csAgents = await (await request("https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/agents.json")).json();
for (const side of ["terrorist", "counter-terrorist"]) {
  const entries = csAgents.filter(item => {
    const team = `${item.team?.id ?? ""} ${item.team?.name ?? ""}`.toLowerCase();
    return side === "counter-terrorist" ? /counter|\bct\b/.test(team) : /terrorist|\bt\b/.test(team) && !/counter|\bct\b/.test(team);
  }).slice(0, 3);
  for (const agent of entries) candidates.push({ id: `cs2-${agent.id}`, name: agent.name.split("|")[0].trim(), category: "Others", source: agent.image, reference: "https://github.com/ByMykel/CSGO-API" });
}
const crossoverNames = ["Kratos", "Ezio Auditore", "Eivor Varinsdottir", "Geralt of Rivia", "Ciri", "Yennefer of Vengerberg", "Doom Slayer", "Master Chief", "Leon S. Kennedy", "Claire Redfield", "Jill Valentine", "Chris Redfield", "Isaac Clarke", "Solid Snake", "Raiden", "Chun-Li", "Ryu", "Lara Croft", "Aloy"];
const cosmetics = await (await request("https://fortnite-api.com/v2/cosmetics/br")).json();
for (const name of crossoverNames) {
  const item = cosmetics.data.find(entry => entry.type?.value === "outfit" && entry.name.toLowerCase() === name.toLowerCase() && entry.images?.featured);
  if (item) candidates.push({ id: `others-${item.id}`, name, category: "Others", source: item.images.featured, reference: "https://fortnite-api.com/", origin: "Licensed crossover character render from Fortnite" });
  else failures.push({ name, reason: "No full character render in source catalog" });
}
for (const [name, slug] of [["Artorias", "34268-dark-souls-artorias-transparent"], ["Solaire", "34331-dark-souls-solaire"]]) {
  try {
    const reference = `https://freepngimg.com/png/${slug}`;
    const html = await (await request(reference)).text();
    const source = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/https:\/\/freepngimg\.com\/(?:uploads|thumb)\/[^"'\s<>]+\.png/)?.[0];
    if (source) candidates.push({ id: `souls-${name.toLowerCase()}`, name, category: "Others", source: source.replaceAll("&amp;", "&"), reference, attribution: "freepngimg.com" });
    else failures.push({ name, reason: "Character PNG not found in source page" });
  } catch (error) { failures.push({ name, reason: error.message }); }
}
let cursor = 0;
async function worker() {
  while (cursor < candidates.length) {
    const item = candidates[cursor++];
    try {
      const bytes = Buffer.from(await (await request(item.source)).arrayBuffer());
      const metadata = await sharp(bytes).metadata();
      if (!metadata.hasAlpha) throw new Error("Source is not a transparent character image");
      const stats = await sharp(bytes).stats();
      if (stats.channels[stats.channels.length - 1].min === 255) throw new Error("Source has an opaque background");
      const filename = item.id.replace(/[^a-z0-9_-]/gi, "-");
      await fs.writeFile(path.join(originalDir, `${filename}.png`), bytes);
      await sharp(bytes).trim().resize({ width: 600, height: 850, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toFile(path.join(renderDir, `${filename}.webp`));
      catalog.push({ id: item.id, name: item.name, category: item.category, src: `/assets/profile-design/characters/${filename}.webp`, source: item.source, reference: item.reference, ...(item.origin ? { origin: item.origin } : {}), ...(item.attribution ? { attribution: item.attribution } : {}) });
    } catch (error) { failures.push({ name: item.name, reason: error.message }); }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
catalog.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
await fs.writeFile(path.join(root, "src/content/profile-characters.json"), JSON.stringify(catalog.map(({ id, name, category, src }) => ({ id, name, category, src })), null, 2));
await fs.writeFile(path.join(root, "assets/profile-design/character-sources.json"), JSON.stringify({ reference: "https://playvalorant.com/en-us/agents/", catalog, failures, note: "Original PNG renders retain third-party ownership. Community and crossover sources are recorded per character. Local frontend catalog, no deployment." }, null, 2));
console.log(JSON.stringify({ counts: Object.fromEntries([...new Set(catalog.map(item => item.category))].map(category => [category, catalog.filter(item => item.category === category).length])), failures }));
