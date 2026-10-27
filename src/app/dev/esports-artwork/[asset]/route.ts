import migratedArtwork from "@/lib/esports/migrated-artwork.json";
import { readEsportsImage } from "@/lib/esports/media-storage";
import { readFile as readLocalFile } from "node:fs/promises";
import migratedLocalArtwork from "@/lib/esports/migrated-local-artwork.json";
import path from "node:path";
import { teamLogos } from "@/content/editorial/team-logos";
import { additionalEventArtwork } from "@/lib/esports/additional-event-artwork";
import pubgmArtwork from "@/lib/esports/pubgm-artwork.json";
import ffmaxArtwork from "@/lib/esports/ffmax-artwork.json";
import activeArtwork from "@/lib/esports/active-event-artwork.json";

async function readFile(file:string){
  const key=path.relative(process.cwd(),file).replaceAll("\\","/");
  if(Object.hasOwn(migratedLocalArtwork,key)){
    const bytes=await readEsportsImage(migratedLocalArtwork[key as keyof typeof migratedLocalArtwork]);
    if(!bytes)throw Error("ARTWORK_UNAVAILABLE");return bytes;
  }
  return readLocalFile(file);
}

// Reuse supplied editorial originals without publishing the private asset library.
export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const headers = { "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex, nofollow, noarchive", "X-Content-Type-Options": "nosniff" };
  if (process.env.NODE_ENV !== "development" ? process.env.ESPORTS_STUDIO_ENABLED!=="true" : !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host") ?? "")) {
    return new Response(null, { status: 404, headers });
  }
  const { asset } = await params;
  const requestedKey=asset+new URL(request.url).search;
  const migratedKey=Object.hasOwn(migratedArtwork,requestedKey)?requestedKey:asset;
  if(Object.hasOwn(migratedArtwork,migratedKey)){
    const name=migratedArtwork[migratedKey as keyof typeof migratedArtwork];
    try{const body=await readEsportsImage(name);if(body)return new Response(new Uint8Array(body),{headers:{...headers,"Content-Type":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".png")?"image/png":name.endsWith(".jpg")?"image/jpeg":"image/webp"}});}catch{return new Response(null,{status:503,headers});}
  }
  const activeFile=Object.hasOwn(activeArtwork,asset)?activeArtwork[asset as keyof typeof activeArtwork]:undefined;
  if(activeFile){try{const bytes=await readFile(path.join(process.cwd(),activeFile));return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":activeFile.endsWith(".svg")?"image/svg+xml":"image/webp"}});}catch{return new Response(null,{status:404,headers});}}
  const ffSupplied=/^(ffmic-2026-spring|ffmic-2026-fall|ffmai-2026-spring|ffmai-2026-summer|ff-ewc-2026)--(winner|runner-up|third-place|award-[0-4])$/.exec(asset);
  const ffFile=Object.hasOwn(ffmaxArtwork,asset)?ffmaxArtwork[asset as keyof typeof ffmaxArtwork]:undefined;
  if(ffSupplied||ffFile){
    const files=ffSupplied?["webp","png","jpg","jpeg"].map(extension=>`assets/esports/event-records/${ffSupplied[1]}/${ffSupplied[2]}.${extension}`):ffFile?.endsWith(".svg")?[ffFile.replace(/\.svg$/,".webp"),ffFile]:[ffFile!];
    for(const file of files){try{const bytes=await readFile(path.join(process.cwd(),file));const extension=path.extname(file);const mime=extension===".svg"?"image/svg+xml":extension===".png"?"image/png":[".jpg",".jpeg"].includes(extension)?"image/jpeg":"image/webp";return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":mime}});}catch{ /* Try the next explicitly allowed image format. */ }}
    return new Response(null,{status:404,headers});
  }
  const pubgmFile = Object.hasOwn(pubgmArtwork,asset) ? pubgmArtwork[asset as keyof typeof pubgmArtwork] : undefined;
  // Exact, fixed filenames let the owner add ceremony photos without changing content records.
  const supplied = /^(pmgo-2026-s1|pmwc-2026|pmmi-2026|pel-2026-spring|pel-2026-summer)--(winner|runner-up|third-place|award-[0-4])$/.exec(asset);
  const pubgmPath = supplied ? `assets/esports/event-records/${supplied[1]}/${supplied[2]}.webp` : pubgmFile;
  if (pubgmPath) {
    try {
      let resolved = pubgmPath;
      let bytes: Buffer;
      if (pubgmPath.endsWith(".svg")) {
        try { bytes=await readFile(path.join(process.cwd(),pubgmPath.replace(/\.svg$/,".webp"))); resolved=pubgmPath.replace(/\.svg$/,".webp"); }
        catch { bytes=await readFile(path.join(process.cwd(),pubgmPath)); }
      } else bytes=await readFile(path.join(process.cwd(),pubgmPath));
      return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":resolved.endsWith(".svg") ? "image/svg+xml" : "image/webp"}});
    } catch { return new Response(null,{status:404,headers}); }
  }
  const additional = Object.hasOwn(additionalEventArtwork,asset) ? additionalEventArtwork[asset] : undefined;
  if (additional) {
    try {
      const bytes = await readFile(path.join(process.cwd(),additional));
      return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":additional.endsWith(".svg") ? "image/svg+xml" : "image/webp"}});
    } catch { return new Response(null,{status:404,headers}); }
  }
  const eventAssets: Record<string,string> = { "bmsd-gladiators-runner-up":"gladiators-runner-up", "bmsd-8bit-second-runner-up":"8bit-second-runner-up", "bmsd-banner":"banner", "bmsd-soul-winner":"soul-owner-winner", "bmsd-soul-podium":"soul-podium", "bmsd-shubh":"shubh", "bmsd-legit":"legit", "bmsd-areeb":"areeb", "bmsd-harsh":"harsh", "bmsd-justin":"justin", "bmsd-aquanox":"aquanox", "bmsd-sarang":"sarang" };
  const team = teamLogos.find(item => `team-${item.id}` === asset);
  const cutout = /^(shubh|legit|areeb|harsh)-cutout$/.exec(asset.replace(/^bmsd-/,""));
  const eventTeam = /^event-team-([a-z0-9]+)$/.exec(asset);
  const eventFile = asset === "bmsd-official-winner" ? "official-BMSD_WinnerBanner" : eventAssets[asset];
  const file = cutout ? `assets/esports/event-records/bmsd-2026/${cutout[1]}-cutout.png` : eventTeam ? `assets/esports/event-records/bmsd-2026/team-logos/${eventTeam[1]}.webp` : team ? `assets/content/team-logos/${team.id}.webp` : asset === "chicken" ? "assets/pmgo-2026-s2/chicken-dinner.png" : eventFile ? `assets/esports/event-records/bmsd-2026/${eventFile}.webp` : null;
  if (!file) return new Response(null, { status: 404, headers });
  try {
    const bytes = await readFile(path.join(process.cwd(), file));
    return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": asset === "chicken" || cutout ? "image/png" : "image/webp" } });
  } catch {
    return new Response(null, { status: 404, headers });
  }
}
