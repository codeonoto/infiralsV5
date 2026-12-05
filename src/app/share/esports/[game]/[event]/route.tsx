/* eslint-disable @next/next/no-img-element -- ImageResponse renders embedded artwork through Satori. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { publicEsportsEventShare } from "@/lib/esports/event-search";
import { readEsportsImage } from "@/lib/esports/media-storage";
import { esportsGame, isEsportsEventAlias } from "@/lib/esports/section-navigation";
import { gameLabelFor } from "@/lib/esports/seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const imageHeaders = { "Cache-Control": "public, max-age=300", "X-Robots-Tag": "noindex" };
const assetPath = /^\/assets\/(?:esports|brand)\/(?:[\w.-]+\/)*[\w.-]+\.(?:avif|jpe?g|png|svg|webp)$/i;
const studioPath = /^\/dev\/esports-studio-media\/([a-f0-9]{64}\.(?:jpg|png|svg|webp))$/;

async function artworkData(src: string | undefined, width: number, height: number, fit: "cover" | "contain") {
  if (!src) return null;
  try {
    const storedName = studioPath.exec(src)?.[1];
    const bytes = storedName ? await readEsportsImage(storedName) :
      assetPath.test(src) && !src.split("/").some(part => part === "." || part === "..")
        ? await readFile(path.join(process.cwd(), "public", src)) : null;
    if (!bytes) return null;
    const png = await sharp(bytes, { limitInputPixels: 40_000_000 }).resize(width, height, {
      fit, background: { r: 0, g: 0, b: 0, alpha: 0 },
    }).png().toBuffer();
    return "data:image/png;base64," + png.toString("base64");
  } catch {
    return null;
  }
}

async function eventArtwork(sources: Array<string | undefined>) {
  for (const src of new Set(sources)) {
    const image = await artworkData(src, 540, 630, "cover");
    if (image) return image;
  }
  return null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ game: string; event: string }> }) {
  const { game: gameSlug, event } = await params;
  const game = esportsGame(gameSlug);
  if (!game || !/^[a-z0-9][a-z0-9-]{0,159}$/.test(event) || isEsportsEventAlias(game, event)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const share = await publicEsportsEventShare(game, event);
  if (!share || share === "redirect") {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const [artwork, logo, brand, bold] = await Promise.all([
    eventArtwork([...share.artwork, "/assets/esports/game-identities/" + game + "-esports.webp"]),
    artworkData(share.logo, 168, 108, "contain"),
    artworkData("/assets/brand/infirals-icon.png", 48, 48, "contain"),
    readFile(path.join(process.cwd(), "public/assets/fonts/share/ArchivoNarrow-Bold.ttf")),
  ]);
  const titleSize = share.name.length > 80 ? 55 : share.name.length > 54 ? 66 : 80;
  return new ImageResponse(
    <div style={{ display: "flex", position: "relative", width: 1200, height: 630, color: "#241e17", backgroundColor: "#f7efda", fontFamily: "Archivo Narrow" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 660, height: 630, padding: "54px 52px 48px 58px", borderLeft: "12px solid #ffda3d" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 29, letterSpacing: 1 }}>
          {brand && <img alt="" src={brand} width={48} height={48} />}
          INFIRALS ESPORTS
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, gap: 17 }}>
          <div style={{ display: "flex", fontSize: 32, color: "#6b4f24" }}>{gameLabelFor(game)}</div>
          <div style={{ display: "flex", fontSize: titleSize, lineHeight: 1.01, letterSpacing: -0.6, wordBreak: "break-word" }}>{share.name}</div>
        </div>
        <div style={{ display: "flex", fontSize: 25, paddingTop: 17, borderTop: "2px solid #c5ad86" }}>infirals.in/esports</div>
      </div>
      <div style={{ display: "flex", position: "relative", width: 540, height: 630, alignItems: "center", justifyContent: "center", backgroundColor: "#2b241d" }}>
        {artwork && <img alt="" src={artwork} width={540} height={630} style={{ position: "absolute", top: 0, left: 0 }} />}
        {logo && <div style={{ display: "flex", position: "absolute", right: 26, bottom: 26, padding: 14, borderRadius: 12, backgroundColor: "#f7efda" }}>
          <img alt="" src={logo} width={168} height={108} />
        </div>}
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Archivo Narrow", data: bold, weight: 700, style: "normal" }], headers: imageHeaders },
  );
}
