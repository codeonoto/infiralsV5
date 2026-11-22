import { pageMetadata } from "@/lib/metadata";
import { termsDocument } from "@/content/legal";
import { LegalDocument } from "@/components/privacy/legal-document";
import { serializeSchema, webPageSchema } from "@/lib/seo";

const description = "INFIRALS account and profile terms, connected services, content responsibilities and website use.";
export const metadata = pageMetadata("Terms of service", description, "/terms");

export default function Page() {
  const schema = webPageSchema({ path: "/terms", name: "Terms of service | INFIRALS", description, breadcrumbs: [{ label: "Home", href: "/" }, { label: "Terms of service", href: "/terms" }] });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><LegalDocument document={termsDocument}/></>;
}
