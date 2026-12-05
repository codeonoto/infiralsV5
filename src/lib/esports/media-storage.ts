import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { localEsportsPreviewDatabase } from "./local-preview";

export const esportsMediaName = /^[a-f0-9]{64}\.(webp|png|jpg|svg)$/;
const localPreviewDirectory = path.join(process.cwd(), ".local/esports-writable-preview/media");
export function oracleEsportsMediaConfigured() {
  return Boolean(process.env.ESPORTS_MEDIA_ORIGIN || process.env.ESPORTS_MEDIA_TOKEN);
}
export async function oracleEsportsMedia(name: string, body?: Buffer) {
  if (!esportsMediaName.test(name) || !process.env.ESPORTS_MEDIA_ORIGIN || !process.env.ESPORTS_MEDIA_TOKEN) throw Error("ESPORTS_MEDIA_UNAVAILABLE");
  const origin = new URL(process.env.ESPORTS_MEDIA_ORIGIN!);
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) throw Error("ESPORTS_MEDIA_ORIGIN_INVALID");
  return fetch(new URL(`/internal-esports-media/${name}`, origin), {
    method: body ? "PUT" : "GET",
    headers: { "X-Esports-Token": process.env.ESPORTS_MEDIA_TOKEN!, ...(body ? { "Content-Type": "application/octet-stream" } : {}) },
    ...(body ? { body: new Uint8Array(body) } : {}),
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30000),
  });
}
export async function storeEsportsImage(body: Buffer) {
  const name = createHash("sha256").update(body).digest("hex") + ".webp";
  const localPreview = Boolean(localEsportsPreviewDatabase());
  if (!localPreview && oracleEsportsMediaConfigured()) {
    const response = await oracleEsportsMedia(name, body);
    if (!response.ok) throw Error("ESPORTS_MEDIA_WRITE_FAILED");
  } else {
    const directory = localPreview ? localPreviewDirectory : path.join(process.cwd(), "output/esports-studio/media");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, name), body, { flag: "wx" }).catch(error => { if (error.code !== "EEXIST") throw error; });
  }
  return `/dev/esports-studio-media/${name}`;
}
const imageCache=new Map<string,Buffer>();let imageCacheBytes=0;
export async function readEsportsImage(name: string) {
  if (!esportsMediaName.test(name)) return null;
  if (localEsportsPreviewDatabase()) {
    const local = await readFile(path.join(localPreviewDirectory, name)).catch(() => null);
    if (local) return local;
  }
  if (oracleEsportsMediaConfigured()) {
    const cached=imageCache.get(name);if(cached){imageCache.delete(name);imageCache.set(name,cached);return cached;}
    const response = await oracleEsportsMedia(name);
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 16 * 1024 * 1024 || createHash("sha256").update(bytes).digest("hex") !== name.split(".")[0]) return null;
    const limit=32*1024*1024;
    if(bytes.length<=limit&&!imageCache.has(name)){while(imageCacheBytes+bytes.length>limit&&imageCache.size){const key=imageCache.keys().next().value!;imageCacheBytes-=imageCache.get(key)!.length;imageCache.delete(key);}imageCache.set(name,bytes);imageCacheBytes+=bytes.length;}
    return bytes;
  }
  return readFile(path.join(process.cwd(), "output/esports-studio/media", name)).catch(() => null);
}
