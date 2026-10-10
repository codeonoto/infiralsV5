import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    return [
      { source: "/privacy-statement", destination: "/privacy", permanent: true },
      { source: "/vision", destination: "/about#vision", permanent: true },
      { source: "/future-platforms", destination: "/about#future-platforms", permanent: true },
    ];
  },
};
export default config;
