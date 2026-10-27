import { redirectLegacyEsports } from "@/lib/esports/legacy-route";
import type { EsportsQuery } from "@/lib/esports/section-navigation";

export default async function LegacyEventPage({ params, searchParams }: { params: Promise<{ eventSlug: string }>; searchParams: Promise<EsportsQuery> }) {
  const [{eventSlug},query]=await Promise.all([params,searchParams]);
  return redirectLegacyEsports(`/esports/events/${eventSlug}`,query);
}
