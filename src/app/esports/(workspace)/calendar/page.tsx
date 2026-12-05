import { permanentRedirect } from "next/navigation";
import { EsportsMatchCalendar } from "@/components/esports/esports-match-calendar";
import { pageMetadata } from "@/lib/metadata";
import { esportsCalendarPageData } from "@/lib/esports/calendar-page-data";
import { esportsGame, esportsHref, queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";

export const metadata = pageMetadata("Esports Match Calendar", "Upcoming match times and event dates across INFIRALS Esports.", "/esports/calendar");
export const dynamic = "force-dynamic";
export default async function CalendarPage({ searchParams }: { searchParams: Promise<EsportsQuery> }) {
  const query = await searchParams;
  const game = esportsGame(queryValue(query.game));
  if (game) permanentRedirect(esportsHref(game, "calendar", query));
  return <EsportsMatchCalendar {...await esportsCalendarPageData()} />;
}
