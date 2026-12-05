import {publicWorkspace} from "@/lib/content/published-workspace";
import {publicationDates} from "@/lib/content/published-metadata";
export const dynamic="force-dynamic";
import type { MetadataRoute } from "next";
import { blogPosts } from "@/content/blog";
import { careerRoles } from "@/content/careers";
import { siteUrl } from "@/lib/metadata";
import { searchPages } from "@/content/search";
import { primaryNavigation } from "@/content/site";
import { publicContent } from "@/lib/content/registry";
import { publishedCompetitions } from "@/lib/esports/automation-server";
import { competitionEventHref, competitionListingRecords } from "@/lib/esports/competition-listing";
import { eventDetailSection } from "@/lib/esports/live-status";
import { esportsHref } from "@/lib/esports/section-navigation";
import { publicStudioSnapshot } from "@/lib/esports/studio-server";
import { localPilotPublications } from "@/lib/esports/staged-event-server";
import { studioScheduled } from "@/lib/esports/studio-model";
import { esportsGames, type GameId } from "@/lib/esports/types";

function sitemapImage(src?: string): string[] | undefined {
  if (!src) return;
  try {
    const image = new URL(src, siteUrl);
    if (image.origin === siteUrl && !image.username && !image.password && !image.search && !image.hash &&
      /^\/(article-media|assets|images)\//.test(image.pathname)) return [image.href];
  } catch {
    // Ignore a cover reference that cannot resolve to a public site image.
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [saved, studio, competitions, shared] = await Promise.all([
    publicWorkspace(),
    publicStudioSnapshot(true).catch(error => {
      console.error("Unable to include published Studio events in sitemap", error);
      return null;
    }),
    publishedCompetitions().catch(error => {
      console.error("Unable to include published automated competitions in sitemap", error);
      return [];
    }),
    localPilotPublications(undefined).catch(error => {
      console.error("Unable to verify shared event visibility for the sitemap", error);
      return null;
    }),
  ]);
  const paths = new Set(["/", ...primaryNavigation.map(page => page.href), ...searchPages.map(page => page.href),
    "/esports/about", "/store", "/about", "/careers", "/privacy", "/terms"]);
  const baseline:MetadataRoute.Sitemap = [
    ...Array.from(paths, path => ({ url: `${siteUrl}${path}` })),
    ...publicContent.paths.map(path => {
      const article = publicContent.find(path);
      const images = sitemapImage(article?.hero?.src);
      return {
        url: `${siteUrl}${path}`,
        ...(article ? { lastModified: article.updatedAt ?? article.publishedAt } : {}),
        ...(images ? { images } : {}),
      };
    }),
    ...blogPosts.map(post => {
      const images = sitemapImage(post.image);
      return { url: `${siteUrl}/blog/${post.slug}`, lastModified: post.published, ...(images ? { images } : {}) };
    }),
    ...careerRoles.map(role => ({ url: `${siteUrl}/careers/${role.slug}` })),
  ];
  const unique=new Map(baseline.map(entry=>[entry.url,entry]));

  // The detail route resolves automated records first, then Studio publications and catalog entries.
  const automated = new Set(competitions.map(event => esportsHref(event.game, `events/${event.id}`)));
  const managed = new Set(studio?.published.map(record => record.id));
  const deleted = new Set(studio?.deleted);

  const gamesWithRankings = new Set<GameId>(
    (studio?.rankings ?? []).filter(board => board.rows.length > 0).map(board => board.game),
  );
  const gamesWithNews = new Set<GameId>();
  const gamesWithOngoing = new Set<GameId>();
  const activeCompetitions = competitions.filter(event => !event.published.supersededBy && !deleted.has(event.id));

  for (const post of studio?.newsroom?.posts ?? []) {
    if (!post.deleted && post.published && post.publishedAt) gamesWithNews.add(post.published.game);
  }
  for (const record of studio?.published ?? []) {
    if (!shared || deleted.has(record.id) || shared.ids.has(record.id)) continue;
    if (record.published.status !== "completed") gamesWithOngoing.add(record.published.event.game);
  }
  for (const event of studio?.catalog ?? []) {
    if (!shared || deleted.has(event.id) || shared.ids.has(event.id)) continue;
    if (event.news?.length) gamesWithNews.add(event.game);
    if (!managed.has(event.id) && event.scheduled && (event.scheduled.status === "Ongoing" || event.scheduled.status === "Upcoming")) {
      gamesWithOngoing.add(event.game);
    }
  }
  for (const { id: game } of esportsGames) {
    if (
      competitionListingRecords(activeCompetitions, game, "ongoing").length > 0 ||
      competitionListingRecords(activeCompetitions, game, "upcoming").length > 0
    ) {
      gamesWithOngoing.add(game);
    }
  }

  for (const { id: game } of esportsGames) {
    const sections = [
      "",
      "events",
      ...(gamesWithOngoing.has(game) ? ["ongoing"] : []),
      ...(gamesWithRankings.has(game) ? ["rankings"] : []),
      ...(gamesWithNews.has(game) ? ["news"] : []),
    ];
    for (const section of sections) {
      const url = siteUrl + esportsHref(game, section);
      unique.set(url, { url });
    }
  }

  for (const event of activeCompetitions) {
    const url = siteUrl + competitionEventHref(event);
    const lastModified = event.publishedAt || undefined;
    unique.set(url, { url, ...(lastModified ? { lastModified } : {}) });
  }
  for (const { id, published, publishedAt } of studio?.published ?? []) {
    const game = published.event.game;
    if (!shared || deleted.has(id) || shared.ids.has(id) || automated.has(esportsHref(game, `events/${id}`))) continue;
    const section = published.status === "completed"
      ? `events/${published.event.id}`
      : eventDetailSection(studioScheduled(published, publishedAt));
    const url = siteUrl + esportsHref(game, section);
    unique.set(url, { url, ...(publishedAt ? { lastModified: publishedAt } : {}) });
  }
  for (const event of studio?.catalog ?? []) {
    if (!shared || managed.has(event.id) || deleted.has(event.id) || shared.ids.has(event.id) ||
      automated.has(esportsHref(event.game, `events/${event.scheduled?.id ?? event.slug}`))) continue;
    const section = event.scheduled ? eventDetailSection(event.scheduled) : `events/${event.slug}`;
    const url = siteUrl + esportsHref(event.game, section);
    const lastModified = event.endsOn || event.startsOn || undefined;
    unique.set(url, { url, ...(lastModified ? { lastModified } : {}) });
  }
  for(const row of saved.published??[]){
    const dates=publicationDates(row);
    const images=sitemapImage(row.article.banner?.src);
    unique.set(siteUrl+row.path,{url:siteUrl+row.path,lastModified:dates.updatedAt??dates.publishedAt,...(images?{images}:{})});
    const root=row.article.kind==="blog"?"/blog":row.article.kind==="guide"?"/guides":"/news";
    for(const category of [root,...(row.article.kind==="blog"?[]:[row.path.split("/").slice(0,-1).join("/")])])if(!unique.has(siteUrl+category))unique.set(siteUrl+category,{url:siteUrl+category});
  }
  return [...unique.values()];
}
