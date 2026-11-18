import type { Metadata } from "next";
import { EsportsFrontPage } from "@/components/esports/esports-front-page";
import { pageMetadata } from "@/lib/metadata";
import { queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";
import { redirectLegacyEsports } from "@/lib/esports/legacy-route";

export const metadata: Metadata = {
  ...pageMetadata("Esports", "Find esports news, ongoing tournaments, upcoming events and recent results from INFIRALS.", "/esports"),
  robots: { index: true, follow: true },
};

export default async function EsportsPage({ searchParams }: { searchParams: Promise<EsportsQuery> }) {
  const query = await searchParams;
  if (queryValue(query.game)) return redirectLegacyEsports("/esports", query);
  const view = queryValue(query.events);
  const page = Number(queryValue(query.page));
  return <EsportsFrontPage eventView={view === "ongoing" || view === "upcoming" || view === "completed" ? view : undefined}
    page={Number.isSafeInteger(page) && page > 0 ? page : 1} />;
}
