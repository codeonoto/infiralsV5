import { redirectLegacyEsports } from "@/lib/esports/legacy-route";
import type { EsportsQuery } from "@/lib/esports/section-navigation";

export default async function LegacyEsportsPage({ searchParams }: { searchParams: Promise<EsportsQuery> }) {
  return redirectLegacyEsports("/esports/events/bmsd-2026",await searchParams);
}
