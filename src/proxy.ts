import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";
import { publicContent } from "@/lib/content/registry";
import {publicWorkspace} from "@/lib/content/published-workspace";
import { localContentAvailable, localContentPath } from "@/lib/dev/content-local-access";
import { localEsportsPreviewDatabase } from "@/lib/esports/local-preview";

async function visitorStatus(request: NextRequest, response: NextResponse) {
  if (!request.nextUrl.pathname.startsWith("/u/")) return response;
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (process.env.MEMBER_PROFILE_ENABLED !== "true") return response;
  const unavailable = !process.env.MEMBER_PROFILE_DATABASE_URL || !process.env.MEMBER_PROFILE_AUTH_URL || !process.env.MEMBER_PROFILE_AUTH_KEY || !process.env.MEMBER_PROFILE_ORIGIN;
  // Stream the visitor shell immediately. The page and public API enforce visibility
  // and render their own recovery state; a second profile fetch here delays every card.
  // Preserve the product recovery page while transmitting the truthful HTTP status.
  return unavailable ? new NextResponse(null, { status: 503, headers: response.headers }) : response;
}

const retiredV3Prefixes = [
  "/vault",
  "/arcade",
  "/earn",
  "/events",
  "/contact",
  "/apply",
  "/studio",
  "/realms/spirals-mc",
  "/sign-in",
  "/sign-up/continue",
  "/sign-up/sso-callback",
  "/player",
  "/dashboard",
  "/profile",
  "/social",
  "/maintenance",
];

function isRetiredV3Path(pathname: string) {
  const normalized = pathname.replace(/\/$/, "").toLowerCase();
  return /^\/creators\/[^/]+$/.test(normalized) ||
    retiredV3Prefixes.some(prefix => normalized === prefix || normalized.startsWith(`${prefix}/`));
}

export async function proxy(request: NextRequest) {
  const localAdminProtection = process.env.NODE_ENV === "development" &&
    (process.env.INFIRALS_LOCAL_ESPORTS_READ_ONLY === "true" || process.env.INFIRALS_LOCAL_ESPORTS_WRITABLE_PREVIEW === "true");
  const localEsportsWrite = /^\/api\/admin\/esports(?:\/|$)/.test(request.nextUrl.pathname) && localEsportsPreviewDatabase();
  if (localAdminProtection && !localEsportsWrite &&
      /^\/api\/admin(?:\/|$)/.test(request.nextUrl.pathname) && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return NextResponse.json({ error: "Admin saves are disabled in this live-data preview." }, {
      status: 403,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (isRetiredV3Path(request.nextUrl.pathname)) {
    return new NextResponse("This legacy page has been permanently removed.", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }
  // Resolve before streaming so dormant/draft paths have a real status in HTML and RSC.
  const contentPath = request.nextUrl.pathname;
  if (/^\/(guides|news)(\/|$)/.test(contentPath)) {
    const path = contentPath.replace(/\/$/, "");
    if (!publicContent.paths.includes(path) && localContentAvailable(request.headers.get("host")) && localContentPath(path)) {
      const destination = request.nextUrl.clone();
      destination.pathname = "/dev/content-c1/local" + path;
      const response = NextResponse.rewrite(destination);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return response;
    }
    const withdrawn = publicContent.withdrawn(path);
    const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };
    if (withdrawn) return new NextResponse(`This article has been withdrawn. ${withdrawn.reason}`, { status: 410, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" } });
    const redirect = publicContent.redirect(path);
    if (redirect) return NextResponse.redirect(new URL(redirect, request.url), 308);
    if (!publicContent.paths.includes(path)) {
      const saved=await publicWorkspace();
      const published=(saved.published??[]).some(row=>row.path===path||row.path.split("/").slice(0,-1).join("/")===path);
      if(!published)return new NextResponse(null, { status: 404, headers });
    }
    return NextResponse.next();
  }
  if (request.nextUrl.pathname === "/dev/content-c1" || request.nextUrl.pathname.startsWith("/dev/content-c1/")) {
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host") ?? "");
    const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" };
    if (process.env.NODE_ENV !== "development" || !local) return new NextResponse(null, { status: 404, headers });
    const response = NextResponse.next();
    for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
    return response;
  }
  if (request.nextUrl.pathname === "/dev/profile-design" || request.nextUrl.pathname.startsWith("/dev/profile-design/") || request.nextUrl.pathname === "/api/dev/profile-regions") {
    if (!profileDesignAvailable(request.headers.get("host"))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
    return NextResponse.next();
  }
  const hasSupabaseCookie = request.cookies.getAll().some(cookie => /^sb-/.test(cookie.name));
  if ((contentPath === "/esports" || contentPath.startsWith("/esports/")) && !hasSupabaseCookie) {
    const publicResponse = NextResponse.next();
    publicResponse.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return publicResponse;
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
    { global: { headers: { "User-Agent": (request.headers.get("user-agent") ?? "").slice(0, 512) } }, cookieOptions: { sameSite: "lax", secure: process.env.NODE_ENV === "production" || request.nextUrl.protocol === "https:" }, cookies: {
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

export const config = {
  matcher: [
    "/u/:path*", "/auth/:path*", "/account/:path*", "/admin/:path*", "/api/admin/:path*",
    "/esports", "/esports/:path*", "/api/member-profile/:path*", "/api/profile-media/:path*",
    "/dev/profile-design/:path*", "/api/dev/profile-regions", "/dev/content-c1/:path*",
    "/guides/:path*", "/news/:path*",
    "/vault", "/vault/:path*", "/arcade", "/arcade/:path*", "/earn", "/earn/:path*",
    "/events", "/events/:path*", "/contact", "/contact/:path*", "/apply", "/apply/:path*",
    "/studio", "/studio/:path*", "/realms/spirals-mc", "/realms/spirals-mc/:path*",
    "/sign-in", "/sign-in/:path*", "/player/:path*", "/dashboard", "/dashboard/:path*",
    "/sign-up/continue/:path*", "/sign-up/sso-callback/:path*", "/creators/:legacyId",
    "/profile", "/social", "/maintenance",
  ],
};
