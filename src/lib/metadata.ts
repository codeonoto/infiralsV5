import type { Metadata } from "next";
import { homeSearch, searchPages } from "@/content/search";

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
      images: [{ url: shareImage, width: 1200, height: 630, alt: "INFIRALS gaming community" }],
    },
    twitter: { card: "summary_large_image", title: `${title} | INFIRALS`, description, images: [shareImage] },
  };
}

export function searchPageMetadata(path: string): Metadata {
  const page = searchPages.find(page => page.href === path);
  if (!page) throw new Error(`Missing search copy for ${path}`);
  return pageMetadata(page.title, page.description, path);
}

export const homeMetadata: Metadata = {
  ...pageMetadata(homeSearch.title, homeSearch.description, "/"),
  title: { absolute: `INFIRALS | ${homeSearch.title}` },
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: {
    ...pageMetadata(homeSearch.title, homeSearch.description, "/").openGraph,
    title: `INFIRALS | ${homeSearch.title}`,
  },
  twitter: {
    card: "summary_large_image", title: `INFIRALS | ${homeSearch.title}`,
    description: homeSearch.description, images: [shareImage],
  },
};

export const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite", "@id": `${siteUrl}/#website`,
      name: "INFIRALS", alternateName: "Infirals", url: `${siteUrl}/`,
      description: homeSearch.description, inLanguage: "en-IN",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "Organization", "@id": `${siteUrl}/#organization`,
      name: "INFIRALS", url: `${siteUrl}/`, logo: `${siteUrl}${shareIcon}`,
      sameAs: ["https://www.youtube.com/@infirals", "https://www.instagram.com/infirals/", "https://www.linkedin.com/company/infirals/"],
    },
  ],
};
