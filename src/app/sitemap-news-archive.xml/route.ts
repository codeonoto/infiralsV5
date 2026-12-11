import { pageSitemapResponse } from "@/lib/search-sitemap";

export const dynamic = "force-dynamic";

export function GET() {
  return pageSitemapResponse("news-archive");
}
