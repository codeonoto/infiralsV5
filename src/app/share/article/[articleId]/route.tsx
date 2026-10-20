/* eslint-disable @next/next/no-img-element -- ImageResponse rasterizes img elements; Next Image is not supported here. */
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { shareCardArticle } from "@/lib/content/share-card";

export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ articleId: string }> }) {
  const article = shareCardArticle((await params).articleId);
  if (!article) return new Response(null, { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  const story = new URL(request.url).searchParams.get("format") === "story";
  const width = story ? 1080 : 1200, height = story ? 1920 : 630;
  let cover: string | null = null;
  if (article.image?.startsWith("/assets/") && !article.image.includes("..")) {
    const bytes = await readFile(path.join(process.cwd(), "public", article.image));
    cover = "data:image/png;base64," + (await sharp(bytes).resize(story ? 1080 : 1200, story ? 900 : 350, { fit: "cover" }).png().toBuffer()).toString("base64");
  }
  return new ImageResponse(<div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fffaf0", borderRadius: story ? 64 : 40, overflow: "hidden", color: article.colour, padding: story ? "110px 64px" : "34px 44px", fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: story ? 34 : 24, fontWeight: 700, paddingBottom: story ? 48 : 22 }}><span>INFIRALS</span><span>{article.topic} / {article.kind}</span></div>
    {cover && <img src={cover} alt="" style={{ width: "100%", height: story ? 760 : 295, objectFit: "cover", borderRadius: story ? 30 : 18 }} />}
    <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", paddingTop: story ? 56 : 22, paddingBottom: story ? 60 : 18 }}><div style={{ fontSize: story ? 76 : 45, fontWeight: 700, lineHeight: 1.12, letterSpacing: "-2px" }}>{article.title}</div></div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px solid " + article.colour, paddingTop: story ? 38 : 18, fontSize: story ? 25 : 23 }}><span>{story ? "infirals.in" + article.path : "infirals.in"}</span>{!story && <span>Read more →</span>}</div>
  </div>, { width, height, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Content-Type-Options": "nosniff", ...(new URL(request.url).searchParams.has("download") ? { "Content-Disposition": `attachment; filename="${article.id}-${story ? "story" : "card"}.png"` } : {}) } });
}
