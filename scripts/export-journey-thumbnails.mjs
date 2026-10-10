import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const names = ["winzestiers", "half-heart-s1", "half-heart-s2", "half-heart-s3", "half-heart-s4", "infirals-s1", "spirals-s1"];
await mkdir("public/assets/realms/journey", { recursive: true });
for (const name of names) {
  await sharp(`assets/realms/journey/generated/${name}.png`).resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 83 }).toFile(`public/assets/realms/journey/${name}.webp`);
}
