"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

function redactMetricsUrl<T extends { url: string }>(event: T): T | null {
  const url = new URL(event.url, window.location.origin);
  // Notification links can contain private confirmation or unsubscribe tokens.
  if (url.pathname.startsWith("/notifications/") || url.pathname.startsWith("/article-preview/")) return null;
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}

export function SiteInsights() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_HOSTING_PLATFORM === "oracle") return null;
  return <><Analytics beforeSend={redactMetricsUrl}/><SpeedInsights beforeSend={redactMetricsUrl}/></>;
}
