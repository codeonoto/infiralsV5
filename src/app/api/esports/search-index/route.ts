import { esportsPageData } from "@/lib/esports/page-data";
import { esportsSearchEntries } from "@/lib/esports/search";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data } = await esportsPageData({ designPreview: true });
  return Response.json(esportsSearchEntries(data), {
    headers: { "Cache-Control": "public, max-age=30" },
  });
}
