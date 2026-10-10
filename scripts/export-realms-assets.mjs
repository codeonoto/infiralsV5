import sharp from "sharp";
import { mkdir, access } from "node:fs/promises";

const source = "S:/CoreProjects/infiralsV3/public/realms/spirals-mc/images";
await mkdir("public/assets/realms/archive", { recursive: true });
for (const [name, location] of [
  ["blocktown", "world/blocktown.png"],
  ["osaka", "world/osaka.png"],
  ["stone-dragon", "builds/stone-dragon.png"],
  ["sword-arena", "pvp/sword-arena.png"],
  ["white-castle", "builds/white-castle.png"],
]) {
  await sharp(`${source}/${location}`).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 86 }).toFile(`public/assets/realms/archive/${name}.webp`);
}
for (const name of ["osaka-editorial", "dragon-editorial", "blocktown-editorial", "paper-texture"]) {
  const input = `assets/realms/${name}.png`;
  if (await access(input).then(() => true, () => false)) {
    await sharp(input).resize({ width: name === "paper-texture" ? 512 : 1600, withoutEnlargement: true }).webp({ quality: name === "paper-texture" ? 40 : 78 }).toFile(`public/assets/realms/${name}.webp`);
  }
}
await sharp("assets/realms/osaka-editorial.png").resize(900, 367, { fit: "cover" }).avif({ quality: 45, effort: 5 }).toFile("public/assets/realms/osaka-feature.avif");
