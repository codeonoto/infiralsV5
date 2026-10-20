import { pageMetadata } from "@/lib/metadata";
import { termsDocument } from "@/content/legal";
import { LegalDocument } from "@/components/privacy/legal-document";

export const metadata = pageMetadata("Terms of service", "INFIRALS account and profile terms, connected services, content responsibilities and website use", "/terms");

export default function Page() {
  return <LegalDocument document={termsDocument}/>;
}
