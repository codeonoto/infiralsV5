import sharp from "sharp";
import { mkdir, writeFile, access } from "node:fs/promises";

const master = "assets/landing/brand/infirals-logo-master.png";
await mkdir("public/assets/brand", { recursive: true });
await sharp(master).resize(1024,1024).png().toFile("public/assets/brand/infirals-logo.png");
await sharp(master).resize(512,512).webp({quality:95}).toFile("public/assets/brand/infirals-logo.webp");
await sharp(master).resize(512,512).png().toFile("src/app/icon.png");
await sharp(master).resize(180,180).png().toFile("src/app/apple-icon.png");

// ICO directory containing PNG payloads for modern browsers at multiple sizes.
const sizes = [16,32,48,64];
const images = await Promise.all(sizes.map(size => sharp(master).resize(size,size).ensureAlpha().png().toBuffer()));
const directory = Buffer.alloc(6 + images.length * 16);
directory.writeUInt16LE(1,2);
directory.writeUInt16LE(images.length,4);
let offset = directory.length;
images.forEach((image,index) => {
  const entry = 6 + index * 16;
  directory[entry] = sizes[index];
  directory[entry+1] = sizes[index];
  directory.writeUInt16LE(1,entry+4);
  directory.writeUInt16LE(32,entry+6);
  directory.writeUInt32LE(image.length,entry+8);
  directory.writeUInt32LE(offset,entry+12);
  offset += image.length;
});
await writeFile("src/app/favicon.ico",Buffer.concat([directory,...images]));

const share = "assets/landing/brand/infirals-share-master.png";
const hasShare = await access(share).then(() => true, () => false);
if (hasShare) {
  await sharp(share).resize(1200,630,{fit:"contain",background:"#e5e5e5"}).jpeg({quality:92,mozjpeg:true}).toFile("public/assets/brand/infirals-share.jpg");
}
