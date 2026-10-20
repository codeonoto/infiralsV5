import "server-only";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/metadata";
import type { ContentCard } from "./types";

export function contentMetadata(path: string, title: string, description: string, article?: ContentCard): Metadata {
  const shareImage = article ? `${siteUrl}/share/article/${encodeURIComponent(article.id)}?v=2` : null;
  return {
    title, description, alternates: { canonical: `${siteUrl}${path}` },
    robots: { index: true, follow: true },
    openGraph: { type: article ? "article" : "website", title, description, url: `${siteUrl}${path}`, images: shareImage ? [{ url: shareImage, width: 1200, height: 630, alt: title }] : [], ...(article ? { publishedTime: article.publishedAt, modifiedTime: article.updatedAt ?? article.publishedAt } : {}) },
    twitter: { card: article ? "summary_large_image" : "summary", title, description, images: shareImage ? [shareImage] : [] },
  };
}
