import { footerArticleSections } from "@/lib/content/footer-articles";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await footerArticleSections(), { headers: { "Cache-Control": "no-store" } });
}
