import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { StoreComingSoon } from "@/components/store/store-coming-soon";
import "./store.css";

export const metadata: Metadata = pageMetadata("Store. Coming Soon", "A little INFIRALS, off-screen. Our future merchandise store is coming soon. Stay close to the community for launch updates.", "/store");

export default function StorePage() {
  return <main id="main" className="store-page"><StoreComingSoon /></main>;
}
