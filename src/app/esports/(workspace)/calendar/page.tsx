import { permanentRedirect } from "next/navigation";
import { EsportsMatchCalendar } from "@/components/esports/esports-match-calendar";
import { pageMetadata } from "@/lib/metadata";
import { esportsCalendarPageData } from "@/lib/esports/calendar-page-data";
import { esportsGame, esportsHref, queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";

export async function generateMetadata() {
  const { entries } = await esportsCalendarPageData();
  return {
    ...pageMetadata("Esports Match Calendar", "Find announced esports tournament dates and match start times, with links to each event on INFIRALS.", "/esports/calendar"),
    robots: { index: entries.length > 0, follow: true },
  };
}
export const dynamic = "force-dynamic";
export default async function CalendarPage({ searchParams }: { searchParams: Promise<EsportsQuery> }) {
  const query = await searchParams;
  const game = esportsGame(queryValue(query.game));
  if (game) permanentRedirect(esportsHref(game, "calendar", query));
  return <EsportsMatchCalendar {...await esportsCalendarPageData()} />;
}
