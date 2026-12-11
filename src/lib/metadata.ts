import type { Metadata } from "next";
import { homeSearch, searchPages } from "@/content/search";
import { officialProfiles, xSkillUrl } from "@/content/site";
import { founder, founderProfileId } from "@/content/team";

export const siteUrl = "https://infirals.in";
export const contactEmail = "official@infirals.in";
export const shareImage = "/assets/brand/infirals-share.jpg";
export const shareIcon = "/assets/brand/infirals-icon.png";

export const organizationId = siteUrl + "/#organization";

type SocialImage = { url: string; alt: string; width?: number; height?: number };

export const homePrimaryImage: SocialImage = {
  url: "/assets/landing/services/minecraft.webp",
  alt: "INFIRALS teddy beside a grass block",
  width: 1200,
  height: 1200,
};

export const aboutPrimaryImage: SocialImage = {
  url: founder.portrait,
  alt: "Illustrated portrait of Deepanshu Sahu, founder of INFIRALS",
  width: 640,
  height: 960,
};

export const founderStructuredData = {
  "@type": "Person",
  "@id": siteUrl + "/about#" + founderProfileId,
  url: siteUrl + "/about#" + founderProfileId,
  name: founder.realName,
  alternateName: founder.alias,
  jobTitle: founder.role,
  image: siteUrl + aboutPrimaryImage.url,
  worksFor: { "@id": organizationId },
  sameAs: founder.socials.filter(profile => profile.platform === "youtube" || profile.platform === "instagram")
    .map(profile => profile.href).filter(href => href.startsWith("https://")),
};

export const organizationStructuredData = {
  "@type": "Organization",
  "@id": organizationId,
  name: "INFIRALS",
  alternateName: "Infirals",
  url: siteUrl + "/",
  description: homeSearch.description,
  logo: { "@type": "ImageObject", url: siteUrl + shareIcon },
  image: siteUrl + shareImage,
  email: contactEmail,
  founder: { "@id": founderStructuredData["@id"] },
  subjectOf: { "@id": siteUrl + "/about#webpage" },
  sameAs: Object.values(officialProfiles),
};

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

const homePageMetadata = pageMetadata(homeSearch.title, homeSearch.description, "/", homePrimaryImage);

export const homeMetadata: Metadata = {
  ...homePageMetadata,
  title: { absolute: `INFIRALS | ${homeSearch.title}` },
  alternates: { canonical: siteUrl + "/", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: {
    ...homePageMetadata.openGraph,
    title: `INFIRALS | ${homeSearch.title}`,
    url: siteUrl + "/",
  },
  twitter: {
    card: "summary_large_image", title: `INFIRALS | ${homeSearch.title}`,
    description: homeSearch.description, images: [{ url: homePrimaryImage.url, alt: homePrimaryImage.alt }],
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
      "@type": "WebPage",
      "@id": siteUrl + "/#webpage",
      url: siteUrl + "/",
      name: "INFIRALS | " + homeSearch.title,
      isPartOf: { "@id": siteUrl + "/#website" },
      about: { "@id": organizationId },
      primaryImageOfPage: { "@type": "ImageObject", url: siteUrl + homePrimaryImage.url },
    },
    organizationStructuredData,
    founderStructuredData,
  ],
};
