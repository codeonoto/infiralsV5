import "server-only";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/metadata";
import type { ContentCard } from "./types";

export function contentMetadata(path: string, title: string, description: string, article?: ContentCard): Metadata {
  return {
    title, description, alternates: { canonical: `${siteUrl}${path}` },
    robots: { index: true, follow: true },
    openGraph: { type: article ? "article" : "website", title, description, url: `${siteUrl}${path}`, images: article?.hero ? [{ url: article.hero.src, alt: article.hero.alt }] : [], ...(article ? { publishedTime: article.publishedAt, modifiedTime: article.updatedAt ?? article.publishedAt } : {}) },
    twitter: { card: article?.hero ? "summary_large_image" : "summary", title, description, images: article?.hero ? [article.hero.src] : [] },
  };
}
