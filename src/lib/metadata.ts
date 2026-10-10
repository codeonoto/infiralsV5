import type { Metadata } from "next";

export const siteUrl = "https://infirals.in";
export const contactEmail = "official@infirals.in";
export const shareImage = "/assets/brand/infirals-share.jpg";

export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | INFIRALS`, description, url: path,
      type: "website", siteName: "INFIRALS", locale: "en_IN",
      images: [{ url: shareImage, width: 1200, height: 630, alt: "INFIRALS — Play. Create. Belong." }],
    },
    twitter: { card: "summary_large_image", title: `${title} | INFIRALS`, description, images: [shareImage] },
  };
}
