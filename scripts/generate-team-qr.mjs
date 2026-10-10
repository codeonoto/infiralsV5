import QRCode from "qrcode";
import jsQR from "jsqr";
import sharp from "sharp";
import fs from "node:fs/promises";

const channels = {
  sblock: "https://www.youtube.com/@SBlockGamer",
  beast: "https://www.youtube.com/@infirals",
  rupesh: "https://www.youtube.com/@rupeshplays69",
  darky: "https://www.youtube.com/@Dark_Radian",
};

(async () => {
  const directory = "public/assets/team/qr";
  await fs.mkdir(directory, { recursive: true });
  for (const [member, url] of Object.entries(channels)) {
    const path = `${directory}/${member}.png`;
    await QRCode.toFile(path, url, { errorCorrectionLevel: "M", margin: 4, scale: 8, color: { dark: "#151917", light: "#ffffff" } });
    const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    if (decoded?.data !== url) throw new Error(`QR verification failed for ${member}`);
    console.log(`${member}: decoded ${decoded.data}`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
