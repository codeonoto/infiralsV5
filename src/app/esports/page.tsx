import type { Metadata } from "next";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { esportsPageData } from "@/lib/esports/page-data";
import { pageMetadata } from "@/lib/metadata";
import { esportsRequestState } from "@/lib/esports/section-navigation";
import { redirectLegacyEsports } from "@/lib/esports/legacy-route";

export const metadata: Metadata = {
  ...pageMetadata("Esports Live Feed", "Follow esports schedules, scores and streams. India-first coverage is being prepared for BGMI, PUBG Mobile, Valorant, CS2 and PUBG PC.", "/esports"),
  robots: { index: false, follow: true },
};

export default async function EsportsPage({ searchParams }: { searchParams: Promise<{ game?: string; canvas?: string }> }) {
  const query = await searchParams;
  if(query.game)return redirectLegacyEsports("/esports",query);
  const page = await esportsPageData({ designPreview:true });
  return <EsportsWorkspace view="live" {...page} {...esportsRequestState(query)} />;
}
