import {downloadArticleImage,articleMediaAsset} from "@/lib/admin/article-media";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {publishedShareArticle} from "@/lib/content/published-share";
export const dynamic="force-dynamic";
import { ShareCardImage } from "@/components/content/share-card-image";

export const runtime = "nodejs";

async function imageData(src: string, width: number, height: number, portrait = false, contain = false) {
  if(src.startsWith("/article-media/")&&articleMediaAsset.test(src.slice(15))){const bytes=await downloadArticleImage(src.slice(15));return "data:image/png;base64,"+(await sharp(bytes).resize(width,height,{fit:"cover"}).png().toBuffer()).toString("base64");}
  if(/^data:image\/(png|jpeg|webp|avif);base64,/.test(src)){const bytes=Buffer.from(src.slice(src.indexOf(",")+1),"base64");return "data:image/png;base64,"+(await sharp(bytes,{limitInputPixels:40000000}).resize(width,height,{fit:"cover"}).png().toBuffer()).toString("base64");}
  if (!src.startsWith("/assets/") || src.includes("..")) throw new Error("Invalid share artwork path");
  const bytes = await readFile(path.join(process.cwd(), "public", src));
  return "data:image/png;base64," + (await sharp(bytes).resize(width, height, { fit: contain ? "contain" : "cover", position: portrait ? "north" : "centre", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).toString("base64");
}

export async function GET(request: Request, { params }: { params: Promise<{ articleId: string }> }) {
  const article = await publishedShareArticle((await params).articleId);
  if (!article) return new Response(null, { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  const query = new URL(request.url).searchParams;
  const story = query.get("format") === "story";
  const [cover, portrait, logoSvg, regular, bold, illustration] = await Promise.all([
    article.image && (article.image.startsWith("/assets/")||article.image.startsWith("data:image/")||article.image.startsWith("/article-media/")) ? imageData(article.image, story ? 920 : 445, story ? 345 : 360) : null,
    imageData(article.portrait, 104, 104, true),
    readFile(path.join(process.cwd(), "public/brand/infirals-mark.svg"), "utf8"),
    readFile(path.join(process.cwd(), "public/assets/fonts/share/ArchivoNarrow-Regular.ttf")),
    readFile(path.join(process.cwd(), "public/assets/fonts/share/ArchivoNarrow-Bold.ttf")),
    story && article.illustration ? imageData(article.illustration, 820, article.title.length > 80 ? 240 : 320, false, true) : null,
  ]);
  const logo = "data:image/svg+xml;base64," + Buffer.from(logoSvg.replaceAll("currentColor", article.colour)).toString("base64");
  return new ImageResponse(<ShareCardImage article={article} cover={cover} portrait={portrait} logo={logo} illustration={illustration} story={story} />, {
    width: story ? 1080 : 1200, height: story ? 1920 : 630,
    fonts: [{ name: "Archivo Narrow", data: regular, weight: 400, style: "normal" }, { name: "Archivo Narrow", data: bold, weight: 700, style: "normal" }],
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...(query.has("download") ? { "Content-Disposition": `attachment; filename="${article.id}-${story ? "story" : "card"}.png"` } : {}) },
  });
}