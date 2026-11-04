import { adsenseConfiguration } from "@/lib/monetization";

export const dynamic = "force-dynamic";

export function GET() {
  const { publisherId } = adsenseConfiguration();
  if (!publisherId) return new Response("", { status: 404 });
  return new Response(`google.com, ${publisherId.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
