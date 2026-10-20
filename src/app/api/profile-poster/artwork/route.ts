import { publicPosterArtwork } from "@/lib/member-profile/poster-artwork.mjs";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const bytes = await publicPosterArtwork(new URL(request.url).searchParams.get("src"));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    return Response.json({ error: "ARTWORK_UNAVAILABLE" }, { status: error instanceof Error && error.message === "ARTWORK_NOT_ALLOWED" ? 400 : 502, headers: { "Cache-Control": "no-store" } });
  }
}
