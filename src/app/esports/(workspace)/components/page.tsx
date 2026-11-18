import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EsportsComponentCatalog } from "@/components/esports/esports-component-catalog";

export const metadata: Metadata = {
  title: "Esports Components",
  robots: { index: false, follow: false },
};

export default function EsportsComponentsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <EsportsComponentCatalog />;
}
