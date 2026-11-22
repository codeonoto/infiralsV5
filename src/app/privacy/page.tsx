import { pageMetadata } from "@/lib/metadata";
import { privacyDocument } from "@/content/legal";
import { LegalDocument } from "@/components/privacy/legal-document";
import { serializeSchema, webPageSchema } from "@/lib/seo";

const description = "Information collection, service providers, retention, privacy choices and cookie settings at INFIRALS.";
export const metadata = pageMetadata("Privacy & cookies", description, "/privacy");

export default function Page() {
  const schema = webPageSchema({ path: "/privacy", name: "Privacy & cookies | INFIRALS", description, breadcrumbs: [{ label: "Home", href: "/" }, { label: "Privacy & cookies", href: "/privacy" }] });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><LegalDocument document={privacyDocument} cookieSettings/></>;
}
