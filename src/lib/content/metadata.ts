import "server-only";
import type { Metadata } from "next";
import { shareImage as defaultShareImage, siteUrl } from "@/lib/metadata";
import { clampSeoDescription, clampSeoTitle } from "@/lib/seo";
import type { ContentCard } from "./types";

export const publicArticleRobots = { index: true, follow: true, "max-image-preview": "large" } as const;

export function contentMetadata(path: string, title: string, description: string, article?: ContentCard): Metadata {
  const shareImage = article ? `${siteUrl}/share/article/${encodeURIComponent(article.id)}?v=2` : `${siteUrl}${defaultShareImage}`;
  const seoTitle = clampSeoTitle(title);
  const seoDescription = clampSeoDescription(description);
  return {
    title: seoTitle,
    description: seoDescription,
    alternates: { canonical: `${siteUrl}${path}` },
    robots: article ? publicArticleRobots : { index: true, follow: true },
    openGraph: {
      type: article ? "article" : "website",
      siteName: "INFIRALS",
      locale: "en_IN",
      title,
      description: seoDescription,
      url: `${siteUrl}${path}`,
      images: shareImage ? [{ url: shareImage, width: 1200, height: 630, alt: title }] : [],
      ...(article ? { publishedTime: article.publishedAt, modifiedTime: article.updatedAt ?? article.publishedAt } : {}),
    },
    twitter: { card: "summary_large_image", title, description: seoDescription, images: shareImage ? [shareImage] : [] },
  };
}
