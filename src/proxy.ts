import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";

async function visitorStatus(request: NextRequest, response: NextResponse) {
  if (!request.nextUrl.pathname.startsWith("/u/")) return response;
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (process.env.MEMBER_PROFILE_ENABLED !== "true") return response;
  let unavailable = !process.env.MEMBER_PROFILE_DATABASE_URL || !process.env.MEMBER_PROFILE_AUTH_URL || !process.env.MEMBER_PROFILE_AUTH_KEY || !process.env.MEMBER_PROFILE_ORIGIN;
  if (!unavailable && /^\/u\/[a-z0-9][a-z0-9_]{2,23}$/.test(request.nextUrl.pathname)) {
    try {
      // Same configured app origin only. API independently verifies Auth/availability.
      const result = await fetch(new URL(`/api/member-profile/public/${request.nextUrl.pathname.slice(3)}`, process.env.MEMBER_PROFILE_ORIGIN), { headers: { cookie: request.cookies.toString(), ...(request.headers.has("authorization") ? { authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store", signal: AbortSignal.timeout(15000) });
      unavailable = result.status >= 500 || result.status === 401;
    } catch { unavailable = true; }
  }
  // Preserve the product recovery page while transmitting the truthful HTTP status.
  return unavailable ? new NextResponse(null, { status: 503, headers: response.headers }) : response;
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/dev/profile-design" || request.nextUrl.pathname.startsWith("/dev/profile-design/") || request.nextUrl.pathname === "/api/dev/profile-regions") {
    if (!profileDesignAvailable(request.headers.get("host"))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
    return NextResponse.next();
  }
  const profileApi = request.nextUrl.pathname.startsWith("/u/") || request.nextUrl.pathname.startsWith("/api/member-profile") || request.nextUrl.pathname.startsWith("/api/profile-media/") || request.nextUrl.pathname === "/account/profile/edit";
  if (profileApi && (process.env.MEMBER_PROFILE_ENABLED !== "true" || !process.env.MEMBER_PROFILE_AUTH_URL || !process.env.MEMBER_PROFILE_AUTH_KEY || request.headers.has("authorization"))) {
    const next = NextResponse.next();
    next.headers.set("Cache-Control", "private, no-store");
    return visitorStatus(request, next);
  }
  if (!profileApi && !accountsEnabled()) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    profileApi ? process.env.MEMBER_PROFILE_AUTH_URL! : process.env.NEXT_PUBLIC_SUPABASE_URL!,
    profileApi ? process.env.MEMBER_PROFILE_AUTH_KEY! : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { global: { headers: { "User-Agent": (request.headers.get("user-agent") ?? "").slice(0, 512) } }, cookieOptions: { sameSite: "lax", secure: request.nextUrl.protocol === "https:" }, cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } },
  );
  try { await supabase.auth.getClaims(); }
  catch (error) { if (!profileApi) throw error; /* Handler independently verifies the session and maps failure. */ }
  response.headers.set("Cache-Control", "private, no-store");
  return visitorStatus(request, response);
}

export const config = { matcher: ["/u/:path*", "/auth/:path*", "/account/:path*", "/api/member-profile/:path*", "/api/profile-media/:path*", "/dev/profile-design/:path*", "/api/dev/profile-regions"] };
