import { shareIcon, siteUrl } from "@/lib/metadata";

type Breadcrumb = { label: string; href: string };
type ArticleInput = {
  type: "BlogPosting" | "Article" | "NewsArticle";
  path: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string | null;
  image?: string | null;
  authors: { name: string; url?: string | null }[];
};

export function absoluteSiteUrl(path: string) {
  return new URL(path, siteUrl).href;
}

export function breadcrumbSchema(items: Breadcrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: absoluteSiteUrl(item.href),
    })),
  };
}

export function clampSeoTitle(title: string, max = 49): string {
  const clean = title.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > 24 ? cut.slice(0, space) : cut).replace(/[\s,;:–—-]+$/, "") + "…";
}

export function clampSeoDescription(text: string, max = 156): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > 80 ? cut.slice(0, space) : cut).replace(/[.,;:!?-]+$/, "") + ".";
}

export function webPageSchema(page: {
  path: string;
  name: string;
  description: string;
  breadcrumbs: Breadcrumb[];
}) {
  const url = absoluteSiteUrl(page.path);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page.name,
      description: page.description,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#organization` },
    },
    breadcrumbSchema(page.breadcrumbs),
  ];
}

export function jobPostingSchema(job: {
  slug: string;
  title: string;
  description: string;
  datePosted: string;
  employmentType: string;
}) {
  const path = `/careers/${job.slug}`;
  const url = absoluteSiteUrl(path);
  return [
    {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      "@id": `${url}#job`,
      title: job.title,
      description: job.description,
      datePosted: job.datePosted,
      employmentType: job.employmentType,
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: "India" },
      hiringOrganization: {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "INFIRALS",
        sameAs: `${siteUrl}/`,
        logo: absoluteSiteUrl(shareIcon),
      },
      url,
    },
    breadcrumbSchema([
      { label: "Home", href: "/" },
      { label: "Careers", href: "/careers" },
      { label: job.title, href: path },
    ]),
  ];
}

export function collectionSchema(collection: {
  path: string;
  name: string;
  description: string;
  items: { path: string; title: string }[];
}) {
  const url = absoluteSiteUrl(collection.path);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    url,
    name: collection.name,
    description: collection.description,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListUnordered",
      numberOfItems: collection.items.length,
      itemListElement: collection.items.map(item => ({
        "@type": "WebPage",
        "@id": absoluteSiteUrl(item.path),
        url: absoluteSiteUrl(item.path),
        name: item.title,
      })),
    },
  };
}

export function articleSchema(article: ArticleInput) {
  const url = absoluteSiteUrl(article.path);
  return {
    "@context": "https://schema.org",
    "@type": article.type,
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    inLanguage: "en-IN",
    author: article.authors.map(author => ({
      "@type": "Person",
      name: author.name,
      ...(author.url ? { url: absoluteSiteUrl(author.url) } : {}),
    })),
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "INFIRALS",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: absoluteSiteUrl(shareIcon) },
    },
    ...(article.image ? { image: [absoluteSiteUrl(article.image)] } : {}),
  };
}

export function serializeSchema(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
