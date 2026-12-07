import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { StoreComingSoon } from "@/components/store/store-coming-soon";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import "./store.css";

const storeTitle = "Official Merchandise Store (Coming Soon)";
const storeDescription = "The INFIRALS merchandise store is coming soon. Follow the community for product announcements and launch updates.";
export const metadata: Metadata = pageMetadata(storeTitle, storeDescription, "/store", {
  url: "/assets/store/saluting-teddy-logo-flipped.webp", alt: "INFIRALS teddy wearing the brand logo",
});

export default function StorePage() {
  const schema = webPageSchema({ path: "/store", name: `${storeTitle} | INFIRALS`, description: storeDescription, breadcrumbs: [{ label: "Home", href: "/" }, { label: "Store", href: "/store" }] });
  return <main id="main" className="store-page"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><StoreComingSoon /></main>;
}
