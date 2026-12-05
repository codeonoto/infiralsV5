import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { esportsPageData } from "@/lib/esports/page-data";
import { completedEventPage, completedEventRecord } from "@/lib/esports/completed-event-page";
import { esportsGame, esportsHref, esportsRequestState, esportsRoute, normalizeEventTab, queryValue, type EsportsQuery } from "@/lib/esports/section-navigation";
import { esportsGames, type EsportsView, type GameId } from "@/lib/esports/types";
import { pageMetadata } from "@/lib/metadata";
import { serializeSchema } from "@/lib/seo";
import { eventDetailSection } from "@/lib/esports/live-status";
import { competitionRecordWithMedia as publishedCompetition, publishedCompetitions } from "@/lib/esports/automation-server";
import { competitionEventHref, competitionListingRecords } from "@/lib/esports/competition-listing";
import { projectCompetitionForTab } from "@/lib/esports/competition-tab-projection";
import { clampSeoTitle, competitionDescription, completedEventDescription, esportsEventJsonLd, esportsSectionDescription, esportsSectionJsonLd, scheduledEventDescription } from "@/lib/esports/seo";
import { CompetitionRecordView } from "@/components/esports/competition-record";
import { publicStudioEvent, studioInitialTime } from "@/lib/esports/studio-server";
import { projectStudioEvent, studioScheduled } from "@/lib/esports/studio-model";
import { publishedNews, withEventNews } from "@/lib/esports/newsroom-server";
import { projectArticleCoverage } from "@/lib/esports/article-coverage";
import { stagedEvent, stagedEventHref } from "@/lib/esports/staged-event-server";
import { gameDisplaySettings } from "@/lib/esports/game-display-server";
import { competitionSections, scheduledEventSections } from "@/lib/esports/event-sections";
import { esportsViewerLocation } from "@/lib/esports/viewer-location";
import { EsportsLineups } from "@/components/esports/esports-lineups";
import { EsportsMatchCalendar } from "@/components/esports/esports-match-calendar";
import { esportsCalendarPageData } from "@/lib/esports/calendar-page-data";
import { archivedSmashEventId, withArchivedSmashFinish } from "@/lib/esports/event-podium";

type Props = { params: Promise<{ game: string; segments?: string[] }>; searchParams: Promise<EsportsQuery> };

const sectionTitles: Record<EsportsView, string> = {
  live: "Live Feed",
  ongoing: "Ongoing Events",
  past: "Past Events",
  rankings: "Rankings",
  news: "News Feed",
  lineups: "Lineups",
  calendar: "Match Calendar",
  event: "Event Record",
  match: "Match Preview",
};

async function sectionHasPublicContent(game: GameId, view: EsportsView): Promise<boolean> {
  if (view === "event" || view === "match" || view === "lineups") return false;
  if (view === "live" || view === "past") return true;
  if (typeof esportsPageData !== "function") return true;
  try {
    if (view === "calendar") return (await esportsCalendarPageData(game)).entries.length > 0;
    const page = await esportsPageData({ designPreview: true, game, view });
    if (view === "rankings") return Boolean(page.data.rankings?.some(board => board.game === game && board.rows.length > 0));
    if (view === "news") return (page.data.news?.[game]?.length ?? 0) > 0;
    if (view === "ongoing") {
      const scheduled = (page.data.scheduledEvents ?? []).some(event => event.game === game && (event.status === "Ongoing" || event.status === "Upcoming"));
      const automated = competitionListingRecords(page.data.competitions ?? [], game, "ongoing").length > 0
        || competitionListingRecords(page.data.competitions ?? [], game, "upcoming").length > 0;
      return scheduled || automated;
    }
    return true;
  } catch {
    return false;
  }
}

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
    const staged = await stagedEvent(esportsHref(game, route.segments?.join("/")), false);
    if (staged?.kind === "hidden") notFound();
    if (staged?.kind === "redirect") return { robots: { index: false, follow: true } };
    const competition = staged?.competition ?? await publishedCompetition(section.eventSlug, game);
    if(competition?.published)return {
      ...pageMetadata(
        clampSeoTitle(competition.published.name),
        competitionDescription(competition.published, game),
        staged?.path ?? esportsHref(game,`events/${competition.id}`),
      ),
      robots:{index:!competition.published.supersededBy,follow:true},
    };
    const { completed, event, scheduled } = await studioEvent(section.eventSlug, game);
    if(completed && event)return {
      ...pageMetadata(
        clampSeoTitle(event.name),
        completedEventDescription(event, game),
        esportsHref(game,`events/${event.id}`),
      ),
      robots:{index:true,follow:true},
    };
    if(section.ongoing&&scheduled?.status!=="Ongoing")notFound();
    if(scheduled)return {
      ...pageMetadata(
        clampSeoTitle(scheduled.name),
        scheduledEventDescription(scheduled, game),
        esportsHref(game,eventDetailSection(scheduled)),
      ),
      robots:{index:true,follow:true},
    };
    const completedEvent=await completedEventRecord(section.eventSlug,game);
    return {
      ...pageMetadata(
        clampSeoTitle(completedEvent.name),
        completedEventDescription(completedEvent, game),
        esportsHref(game,`events/${completedEvent.slug}`),
      ),
      robots:{index:true,follow:true},
    };
  }
  const label=esportsGames.find(item=>item.id===game)!.label;
  const title=sectionTitles[section.view];
  const preview = section.view === "event" || section.view === "match";
  const index = !preview && await sectionHasPublicContent(game, section.view);
  return {
    ...pageMetadata(
      clampSeoTitle(`${label} ${title}`),
      esportsSectionDescription(game, section.view),
      esportsHref(game,route.segments?.join("/")),
    ),
    robots:{index,follow:!preview},
  };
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
    const requestedTab = normalizeEventTab(queryValue(query.tab));
    const staged = await stagedEvent(canonical, requestedTab === "news");
    if (staged?.kind === "hidden") notFound();
    if (staged?.kind === "redirect") permanentRedirect(stagedEventHref(staged.path, query));
    const competition = staged?.competition ?? await publishedCompetition(section.eventSlug, game);
    if(competition?.published){
      if(section.ongoing && !staged)permanentRedirect(esportsHref(game,`events/${competition.id}`,query));
      const news = staged?.news ?? [
        ...(await publishedNews())
          .filter(post => post.game === game && (post.eventId === competition.id || post.eventId === competition.published.legacyId))
          .map(post => ({ ...post.entry, eventName: competition.published.name })),
        ...(requestedTab === "news" ? await projectArticleCoverage(competition.published) : []),
      ];
      const [display, now] = await Promise.all([gameDisplaySettings(game), studioInitialTime()]);
      const sections = competitionSections(competition.published, Boolean(staged?.hasNews || news.length ||
        competition.published.articleLinks?.length), display.hiddenSections);
      const activeTab = sections.includes(requestedTab) ? requestedTab : "overview";
      const legacyResultId = activeTab === "overview" ? archivedSmashEventId(competition.published) : undefined;
      const legacy = legacyResultId ? await publicStudioEvent(legacyResultId) : undefined;
      const legacyPublication = legacy?.published;
      let previous = legacy?.catalog?.scheduled ? undefined : legacy?.catalog ?? undefined;
      if (legacyPublication) {
        previous = legacyPublication.published.status === "completed"
          ? projectStudioEvent(legacyPublication.published,new Date(legacyPublication.publishedAt).toISOString()) : undefined;
      }
      const viewerEvent = withArchivedSmashFinish(competition.published,previous);
      const projected = projectCompetitionForTab(viewerEvent, activeTab);
      const initialMatchId = activeTab === "matches" ? queryValue(query.match) : undefined;
      const viewerLocation = esportsViewerLocation(query);
      const jsonLd = esportsEventJsonLd({
        game,
        path: staged?.path ?? esportsHref(game, `events/${competition.id}`),
        name: competition.published.name,
        description: competitionDescription(competition.published, game),
        startsOn: competition.published.startsOn,
        endsOn: competition.published.endsOn,
        status: competition.published.lifecycle?.phase ?? competition.published.status,
        organizer: competition.published.organizer,
        venue: competition.published.venue,
        image: competition.published.media?.bannerSrc ?? competition.published.media?.logoSrc ?? null,
      });
      return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} /><CompetitionRecordView
        key={[initialMatchId,viewerLocation.stage,viewerLocation.day,viewerLocation.team].join(":")} event={projected} checkedAt={competition.checkedAt} activeTab={activeTab} initialMatchId={initialMatchId}
        news={activeTab === "news" ? news : []} sharedLayout sections={sections} display={display} viewerLocation={viewerLocation} now={now}/></>;
    }
    const {completed,event,scheduled}=await studioEvent(section.eventSlug,game);
    if(completed&&event&&section.ongoing)permanentRedirect(esportsHref(game,`events/${event.id}`,query));
    if(section.ongoing&&scheduled?.status!=="Ongoing")notFound();
    if(scheduled){
      if(scheduled.status==="Ongoing"&&!section.ongoing)permanentRedirect(esportsHref(game,eventDetailSection(scheduled),query));
      const page=await esportsPageData({designPreview:true,game,view:section.view});
      const ongoingEvent=event?.checkpoint ? await withEventNews(event) : undefined;
      const tab=scheduledEventSections(scheduled, ongoingEvent).includes(requestedTab) ? requestedTab : "overview";
      const jsonLd = esportsEventJsonLd({
        game,
        path: esportsHref(game, eventDetailSection(scheduled)),
        name: scheduled.name,
        description: scheduledEventDescription(scheduled, game),
        startsOn: event?.startsOn ?? null,
        endsOn: event?.endsOn ?? null,
        status: scheduled.status.toLowerCase(),
        organizer: scheduled.organizers?.[0] ?? null,
        venue: scheduled.venue ?? null,
        image: scheduled.bannerSrc ?? scheduled.logoSrc ?? null,
      });
      return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} /><EsportsWorkspace view="event" {...page} initialGame={game} scheduledEvent={scheduled} ongoingEvent={ongoingEvent} eventTab={tab??"overview"} /></>;
    }
    return completedEventPage(section.eventSlug,queryValue(query.tab),game,query);
  }
  if(["event","match"].includes(section.view) && game!=="valorant")permanentRedirect(esportsHref(game,"",{canvas:query.canvas}));
  if(["event","match"].includes(section.view) && process.env.NODE_ENV !== "development")notFound();
  if (section.view === "calendar") {
    const title = `${esportsGames.find(item => item.id === game)!.label} ${sectionTitles.calendar}`;
    const jsonLd = esportsSectionJsonLd({ game, view: "calendar", path: canonical, title,
      description: esportsSectionDescription(game, "calendar") });
    return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} />
      <EsportsMatchCalendar key={game} game={game} {...await esportsCalendarPageData(game)} />
    </>;
  }
  if(section.view === "lineups") {
    const records = await publishedCompetitions(game);
    const candidates = (["ongoing","upcoming","past"] as const).flatMap(category => competitionListingRecords(records,game,category));
    const requested = queryValue(query.event);
    const selected = candidates.find(record=>record.id===requested) ?? candidates[0];
    const record = selected ? await publishedCompetition(selected.id,game) : null;
    const event = record?.published;
    return <EsportsLineups key={selected?.id ?? game} game={game} events={candidates.map(row=>({id:row.id,label:row.published.name}))}
      selected={selected?.id ?? ""} path={record ? competitionEventHref(record) : undefined}
      event={event && { id:event.id, game:event.game, name:event.name, showTeamFlags:event.showTeamFlags,
        media:{teamLogos:event.media?.teamLogos},
        stages:event.stages.map(({id,name,groups}) => ({id,name,groups})),
        teams:event.teams.map(({id,name,code,countryCode,qualification,roster}) => ({id,name,code,countryCode,qualification,
          roster:roster.map(({id,name,role,isIgl,isStaff}) => ({id,name,role,isIgl,isStaff})),
        })),
      }}/>;
  }
  const page=await esportsPageData({designPreview:true,game,view:section.view});
  const feedTarget=section.view === "live" ? esportsViewerLocation(query) : undefined;
  if (feedTarget?.event && !page.data.liveFeeds?.[game]?.competitionFeeds?.some(row => row.id === feedTarget.event)) {
    const archived=page.data.competitions?.find(record => record.id === feedTarget.event && !record.published.supersededBy);
    if (archived) {
      const params = new URLSearchParams({tab: "overview"});
      if (feedTarget.stage) params.set("stage", feedTarget.stage);
      if (feedTarget.team) params.set("team", feedTarget.team);
      if (feedTarget.day) params.set("day", feedTarget.day);
      redirect(`${competitionEventHref(archived)}?${params}`);
    }
  }
  const fixture=queryValue(query.fixture);
  if(fixture && ["event","match"].includes(section.view) && !page.data.events.some(event=>event.id===fixture && event.game===game))notFound();
  const label = esportsGames.find(item => item.id === game)!.label;
  const jsonLd = esportsSectionJsonLd({
    game,
    view: section.view,
    path: canonical,
    title: `${label} ${sectionTitles[section.view]} | INFIRALS`,
    description: esportsSectionDescription(game, section.view),
  });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} /><EsportsWorkspace view={section.view} {...page} feedTarget={feedTarget} {...esportsRequestState({game,canvas:queryValue(query.canvas)})} /></>;
}
