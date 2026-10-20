import { pageMetadata } from "@/lib/metadata";
import { privacyDocument } from "@/content/legal";
import { LegalDocument } from "@/components/privacy/legal-document";

export const metadata = pageMetadata("Privacy & cookies", "Information collection, service providers, retention, privacy choices and cookie settings at INFIRALS", "/privacy");

export default function Page() {
  return <LegalDocument document={privacyDocument} cookieSettings/>;
}
