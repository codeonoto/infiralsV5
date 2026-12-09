import { xSkillLaunchPath } from "@/content/site";

export function GET(request: Request) {
  const { search } = new URL(request.url);
  // An empty query component bypasses cached redirects from the former canonical URL.
  // Keep any existing parameters and use an empty separator to vary that cache key too.
  const query = search ? `${search}&` : "?";

  return new Response(null, {
    status: 308,
    headers: {
      Location: `${xSkillLaunchPath}${query}`,
      "Cache-Control": "no-store",
    },
  });
}
