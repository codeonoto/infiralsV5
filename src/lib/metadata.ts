import type { Metadata } from "next";

export const siteUrl = "https://infirals.in";
export const contactEmail = "official@infirals.in";
export const shareImage = "/assets/brand/infirals-share.jpg";
export const shareIcon = "/assets/brand/infirals-icon.png";

export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | INFIRALS`, description, url: path,
      type: "website", siteName: "INFIRALS", locale: "en_IN",
      images: [{ url: shareIcon, width: 512, height: 512, alt: "INFIRALS infinity and feather logo" }],
    },
    twitter: { card: "summary_large_image", title: `${title} | INFIRALS`, description, images: [shareImage] },
  };
}
