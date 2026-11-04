import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  // Separate local P4 compiler/cache; never share the running website's dev output.
  ...(process.env.MEMBER_PROFILE_ISOLATED_TEST === "yes" && ["yes", "p5", "p6", "p7"].includes(process.env.MEMBER_PROFILE_TEST_DIST ?? "") ? { distDir: process.env.MEMBER_PROFILE_TEST_DIST === "p7" ? ".next-profile-p7" : process.env.MEMBER_PROFILE_TEST_DIST === "p6" ? ".next-profile-p6" : process.env.MEMBER_PROFILE_TEST_DIST === "p5" ? ".next-profile-p5" : ".next-profile-p4" } : {}),
  poweredByHeader: false,
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"SAMEORIGIN"},
      {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
      // Enforce safe structural restrictions while script/source policy is observed.
      {key:"Content-Security-Policy",value:"base-uri 'self'; object-src 'none'; frame-ancestors 'self'"},
    ]}];
  },
  outputFileTracingExcludes: { "/*": ["./.local/**"], "/api/admin/logs": ["**/.ssh/**"] },
  outputFileTracingIncludes: { "/api/admin/logs": ["./scripts/hosting/oracle-admin-live-logs.py", "./scripts/hosting/oracle-admin-observer.py"], "/share/article/*": ["./public/assets/content/articles/*.webp", "./public/assets/landing/blog/*.webp", "./public/assets/fonts/share/*.ttf", "./public/assets/team/beast.webp", "./public/assets/team/sblock-author-hands.webp", "./public/brand/infirals-mark.svg"] },
  // Only static artwork may enter the shared image cache. Profile media must
  // retain per-request viewer/attachment authorization, including after blocks.
  images: { localPatterns: ["/assets/**", "/brand/**", "/images/**", "/previews/**", "/_next/static/media/**"].map(pathname => ({ pathname, search: "" })) },
  allowedDevOrigins: ["127.0.0.1"],
  // Preserve complete 15 MiB character multipart bodies through session proxy.
  // The P3 handler independently enforces the smaller file/body limits.
  experimental: { ...(process.env.INFIRALS_BUILD_WEBPACK === "yes" ? { cpus: 1, webpackMemoryOptimizations: true } : {}), proxyClientMaxBodySize: "16mb", cssChunking: process.env.INFIRALS_BUILD_WEBPACK === "yes" ? true : "graph" },
  async redirects() {
    return [
      { source: "/studio", destination: "/xstudios", permanent: true },
      // Keep links to the closed Spirals server useful through its public archive.
      { source: "/realms/spirals-mc", destination: "/realms#spirals", permanent: true },
      { source: "/realms/spirals-mc/pvp", destination: "/realms#spirals-pvp", permanent: true },
      { source: "/realms/spirals-mc/mc-store", destination: "/realms#spirals-world", permanent: true },
      { source: "/sign-up", destination: "/auth?view=signup", permanent: true },
      { source: "/privacy-statement", destination: "/privacy", permanent: true },
      { source: "/vision", destination: "/about#vision", permanent: true },
      { source: "/future-platforms", destination: "/about#future-platforms", permanent: true },
    ];
  },
};
export default config;
