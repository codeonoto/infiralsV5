import { pageMetadata } from "@/lib/metadata";
import { termsDocument } from "@/content/legal";
import { LegalDocument } from "@/components/privacy/legal-document";

export const metadata = pageMetadata("Terms of services", "Public website terms, responsible use and planned INFIRALS platforms", "/terms");

export default function Page() {
  return <LegalDocument document={termsDocument}/>;
}
