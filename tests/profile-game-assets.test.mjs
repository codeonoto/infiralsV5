import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { decodeShortcutIcon } from "../src/lib/dev/steam-shortcut-icon.ts";
import { steamGameCategory } from "../src/lib/dev/steam-game-category.ts";

test("automatic categories use dominant genres instead of a secondary FPS tag", () => {
  assert.equal(steamGameCategory([{ tagid: 4182 }, { tagid: 1625 }, { tagid: 1664 }, { tagid: 3839 }, { tagid: 5923 }, { tagid: 1663 }], ["Action", "Adventure"]), "Puzzle");
  assert.equal(steamGameCategory([{ tagid: 4115 }, { tagid: 1695 }, { tagid: 6650 }, { tagid: 122 }, { tagid: 1663 }], ["Action", "RPG"]), "RPG");
  assert.equal(steamGameCategory([{ tagid: 1663 }, { tagid: 19 }], ["Action"]), "FPS");
  assert.equal(steamGameCategory([], ["Sports"]), "Sports");
  assert.equal(steamGameCategory([], []), "Action");
});

test("shortcut decoding chooses the largest native PNG frame without upscaling", async () => {
  const frames = await Promise.all([2, 4].map(size => sharp({ create: { width: size, height: size, channels: 4, background: "red" } }).png().toBuffer()));
  const header = Buffer.alloc(6 + frames.length * 16);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach((frame, index) => {
    const entry = 6 + index * 16;
    header[entry] = header[entry + 1] = [2, 4][index];
    header.writeUInt16LE(32, entry + 6); header.writeUInt32LE(frame.length, entry + 8); header.writeUInt32LE(offset, entry + 12);
    offset += frame.length;
  });
  const icon = await decodeShortcutIcon(Buffer.concat([header, ...frames]));
  assert.equal((await icon.metadata()).width, 4);
});

test("bitmap shortcut frames preserve row orientation and transparency masks", async () => {
  const directory = Buffer.alloc(22); directory.writeUInt16LE(1, 2); directory.writeUInt16LE(1, 4); directory[6] = directory[7] = 2;
  directory.writeUInt16LE(32, 12); directory.writeUInt32LE(64, 14); directory.writeUInt32LE(22, 18);
  const frame = Buffer.alloc(64); frame.writeUInt32LE(40, 0); frame.writeInt32LE(2, 4); frame.writeInt32LE(4, 8); frame.writeUInt16LE(1, 12); frame.writeUInt16LE(32, 14);
  // Bottom row is blue/green, top row red/white in BGRA order.
  Buffer.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]).copy(frame, 40);
  frame[60] = 64; // AND mask hides the top-right white pixel.
  const icon = await decodeShortcutIcon(Buffer.concat([directory, frame]));
  const raw = await icon.raw().toBuffer();
  assert.deepEqual([...raw.subarray(0, 8)], [255, 0, 0, 255, 255, 255, 255, 0]);
  assert.deepEqual([...raw.subarray(8, 12)], [0, 0, 255, 255]);
  await assert.rejects(decodeShortcutIcon(Buffer.alloc(3)), /Invalid ICO/);
});
