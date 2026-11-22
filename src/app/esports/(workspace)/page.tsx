import type { Metadata } from "next";
import { EsportsFrontPage } from "@/components/esports/esports-front-page";
import { searchPageMetadata } from "@/lib/metadata";
import { queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";
import { redirectLegacyEsports } from "@/lib/esports/legacy-route";
import { serializeSchema, webPageSchema } from "@/lib/seo";

export const metadata: Metadata = {
  ...searchPageMetadata("/esports"),
  robots: { index: true, follow: true },
};

export default async function EsportsPage({ searchParams }: { searchParams: Promise<EsportsQuery> }) {
  const query = await searchParams;
  if (queryValue(query.game)) return redirectLegacyEsports("/esports", query);
  const view = queryValue(query.events);
  const page = Number(queryValue(query.page));
  const schema = webPageSchema({ path: "/esports", name: String(metadata.title), description: String(metadata.description), breadcrumbs: [{ label: "Home", href: "/" }, { label: "Esports", href: "/esports" }] });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><EsportsFrontPage eventView={view === "ongoing" || view === "upcoming" || view === "completed" ? view : undefined}
    page={Number.isSafeInteger(page) && page > 0 ? page : 1} /></>;
}
