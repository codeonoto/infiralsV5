import sharp from "sharp";
const names = ["highway-lights", "sugarcane", "driving", "highway-ocean"];
for (const name of names) {
  await sharp(`assets/realms/streams/generated/${name}.png`).resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 83 }).toFile(`public/assets/realms/streams/${name}.webp`);
}
