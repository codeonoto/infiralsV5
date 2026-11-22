import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { esportsPageData } from "@/lib/esports/page-data";
import { completedEventPage, completedEventRecord } from "@/lib/esports/completed-event-page";
import { esportsGame, esportsHref, esportsRequestState, esportsRoute, normalizeEventTab, queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";
import { esportsGames } from "@/lib/esports/types";
import { pageMetadata } from "@/lib/metadata";
import { eventDetailSection } from "@/lib/esports/live-status";
import { competitionRecordWithMedia as publishedCompetition } from "@/lib/esports/automation-server";
import { CompetitionRecordView } from "@/components/esports/competition-record";
import { publicStudioEvent } from "@/lib/esports/studio-server";
import { projectStudioEvent, studioScheduled } from "@/lib/esports/studio-model";

type Props = { params: Promise<{ game: string; segments?: string[] }>; searchParams: Promise<EsportsQuery> };

async function studioEvent(id: string, game: NonNullable<ReturnType<typeof esportsGame>>) {
  const record = await publicStudioEvent(id);
  if (record.deleted) notFound();
  const document = record.published?.published;
  if (document?.event.game === game && record.published) {
    const at = new Date(record.published.publishedAt).toISOString();
    return { completed: document.status === "completed", event: projectStudioEvent(document, at),
      scheduled: document.status === "completed" ? undefined : studioScheduled(document, at) };
  }
  const catalog = record.catalog?.game === game ? record.catalog : null;
  return { completed: false, event: catalog ?? undefined, scheduled: catalog?.scheduled };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route=await params;
  const game=esportsGame(route.game);
  const section=esportsRoute(route.segments);
  if(!game || !section)return {robots:{index:false,follow:false}};
  if(section.eventSlug) {
    const competition=await publishedCompetition(section.eventSlug,game);
    if(competition?.published)return {...pageMetadata(competition.published.name,"Event dates, source-backed results and coverage status.",esportsHref(game,`events/${competition.id}`)),robots:{index:!competition.published.supersededBy,follow:true}};
    const { completed, event, scheduled } = await studioEvent(section.eventSlug, game);
    if(completed && event)return {...pageMetadata(`${event.name} · Completed event`,"Event results and standings.",esportsHref(game,`events/${event.id}`)),robots:{index:true,follow:true}};
    if(section.ongoing&&scheduled?.status!=="Ongoing")notFound();
    if(scheduled)return {...pageMetadata(`${scheduled.name} · ${scheduled.status} event`,"Event schedule, participants and published results.",esportsHref(game,eventDetailSection(scheduled))),robots:{index:true,follow:true}};
    const completedEvent=await completedEventRecord(section.eventSlug,game);
    return {...pageMetadata(`${completedEvent.name} · Completed event`,"Event results, standings, match recordings and qualification paths.",esportsHref(game,`events/${completedEvent.slug}`)),robots:{index:true,follow:true}};
  }
  const label=esportsGames.find(item=>item.id===game)!.label;
  const title=({live:"Live Feed",ongoing:"Ongoing Events",past:"Past Events",rankings:"Rankings",news:"News Feed",lineups:"Lineups",event:"Event Record",match:"Match Preview"} as const)[section.view];
  const preview = section.view === "event" || section.view === "match";
  const index = !preview && (section.view !== "lineups" || game === "bgmi");
  return {...pageMetadata(`${label} ${title}`,`INFIRALS ${label} esports ${title.toLowerCase()}.`,esportsHref(game,route.segments?.join("/"))),robots:{index,follow:!preview}};
}

export default async function GameEsportsPage({ params, searchParams }: Props) {
  const [route,query]=await Promise.all([params,searchParams]);
  const game=esportsGame(route.game);
  if(!game)notFound();
  const segments=route.segments ?? [];
  if(segments.length === 1 && segments[0] === "past-events")permanentRedirect(esportsHref(game,"events",query));
  if(segments.length === 1 && segments[0] === "components") {
    const clean={...query};for(const key of ["section","fixture","tab"])delete clean[key];
    permanentRedirect(esportsHref(game,"",clean));
  }
  if(queryValue(query.section)==="components") {
    const clean={...query};for(const key of ["section","fixture","tab"])delete clean[key];
    permanentRedirect(esportsHref(game,"",clean));
  }
  const section=esportsRoute(segments);
  if(!section)notFound();
  const canonical=esportsHref(game,segments.join("/"));
  if(`/esports/${route.game}${segments.length ? "/"+segments.join("/") : ""}` !== canonical || query.game !== undefined || query.canvas !== undefined)permanentRedirect(esportsHref(game,segments.join("/"),query));
  if(section.eventSlug){
    const competition=await publishedCompetition(section.eventSlug,game);
    if(competition?.published){
      if(section.ongoing)permanentRedirect(esportsHref(game,`events/${competition.id}`,query));
      return <CompetitionRecordView event={competition.published} checkedAt={competition.checkedAt} activeTab={normalizeEventTab(queryValue(query.tab))}/>;
    }
    const {completed,event,scheduled}=await studioEvent(section.eventSlug,game);
    if(completed&&event&&section.ongoing)permanentRedirect(esportsHref(game,`events/${event.id}`,query));
    if(section.ongoing&&scheduled?.status!=="Ongoing")notFound();
    if(scheduled){
      if(scheduled.status==="Ongoing"&&!section.ongoing)permanentRedirect(esportsHref(game,eventDetailSection(scheduled),query));
      const requestedTab=normalizeEventTab(queryValue(query.tab));
      const tab=scheduled.status==="Upcoming"&&!["overview","teams","news"].includes(requestedTab)?"overview":requestedTab;
      const page=await esportsPageData({designPreview:true,game,view:section.view});
      const ongoingEvent=event?.checkpoint ? await (await import("@/lib/esports/newsroom-server")).withEventNews(event) : undefined;
      return <EsportsWorkspace view="event" {...page} initialGame={game} scheduledEvent={scheduled} ongoingEvent={ongoingEvent} eventTab={tab??"overview"} />;
    }
    return completedEventPage(section.eventSlug,queryValue(query.tab),game);
  }
  if(["event","match"].includes(section.view) && game!=="valorant")permanentRedirect(esportsHref(game,"",{canvas:query.canvas}));
  if(["event","match"].includes(section.view) && process.env.NODE_ENV !== "development")notFound();
  const page=await esportsPageData({designPreview:true,game,view:section.view});
  const fixture=queryValue(query.fixture);
  if(fixture && ["event","match"].includes(section.view) && !page.data.events.some(event=>event.id===fixture && event.game===game))notFound();
  return <EsportsWorkspace view={section.view} {...page} {...esportsRequestState({game,canvas:queryValue(query.canvas)})} />;
}
