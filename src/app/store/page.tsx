import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { StoreComingSoon } from "@/components/store/store-coming-soon";
import "./store.css";

export const metadata: Metadata = pageMetadata("Store", "The INFIRALS merchandise store is coming soon. Follow the community for product announcements and launch updates.", "/store");

export default function StorePage() {
  return <main id="main" className="store-page"><StoreComingSoon /></main>;
}
