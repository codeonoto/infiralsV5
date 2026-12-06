import type { Metadata } from "next";
import { homeSearch, searchPages } from "@/content/search";
import { officialProfiles, xSkillUrl } from "@/content/site";

export const siteUrl = "https://infirals.in";
export const contactEmail = "official@infirals.in";
export const shareImage = "/assets/brand/infirals-share.jpg";
export const shareIcon = "/assets/brand/infirals-icon.png";

export const organizationId = siteUrl + "/#organization";

type SocialImage = { url: string; alt: string; width?: number; height?: number };

export function pageMetadata(title: string, description: string, path: string, socialImage?: SocialImage): Metadata {
  const image = socialImage ?? { url: shareImage, width: 1200, height: 630, alt: "INFIRALS gaming community" };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | INFIRALS`, description, url: path,
      type: "website", siteName: "INFIRALS", locale: "en_IN",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: `${title} | INFIRALS`, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export function searchPageMetadata(path: string): Metadata {
  const page = searchPages.find(page => page.href === path);
  if (!page) throw new Error(`Missing search copy for ${path}`);
  return pageMetadata(page.title, page.description, path, "image" in page ? page.image : undefined);
}

export const homeMetadata: Metadata = {
  ...pageMetadata(homeSearch.title, homeSearch.description, "/"),
  title: { absolute: `INFIRALS | ${homeSearch.title}` },
  alternates: { canonical: siteUrl + "/", types: { "application/rss+xml": "/feed.xml" } },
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
      publisher: { "@id": organizationId },
      mentions: { "@type": "WebPage", name: "xSkill", url: xSkillUrl },
    },
    {
      "@type": "Organization", "@id": organizationId,
      name: "INFIRALS", alternateName: "Infirals", url: siteUrl + "/",
      description: homeSearch.description,
      logo: { "@type": "ImageObject", url: siteUrl + shareIcon },
      image: siteUrl + shareImage,
      email: contactEmail,
      subjectOf: { "@id": siteUrl + "/about#webpage" },
      sameAs: Object.values(officialProfiles),
    },
  ],
};
