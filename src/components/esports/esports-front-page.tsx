import { cache, Suspense, type ReactNode } from "react";
import Link from "next/link";
import { esportsInstagramUrl } from "@/content/site";
import { ArrowRightIcon, ArrowUpRightIcon, BroadcastIcon, CalendarBlankIcon, FlagCheckeredIcon } from "@phosphor-icons/react/dist/ssr";
import { publicWorkspace, workspaceCards } from "@/lib/content/published-workspace";
import { esportsPageData } from "@/lib/esports/page-data";
import { frontPageEvents, type FrontPageEvent } from "@/lib/esports/front-page-events";
import { CompetitionChampionArtwork } from "./competition-champion-artwork";
import { esportsGames, esportsPlatforms, type GameId } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import type { ContentCard } from "@/lib/content/types";
import { FrontPageImage } from "./front-page-image";
import { EsportsArtworkImage } from "./esports-artwork-image";
import styles from "./esports-front-page.module.css";

const articleDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});

export function EsportsDateLabel({ label, dateTime }: { label: string; dateTime?: string }) {
  const display = label.replace(/\b(\d{2})-(\d{2})-(\d{4})\b/g, (original, day, month, year) => {
    const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === `${year}-${month}-${day}`
      ? articleDate.format(date) : original;
  });
  return <span className={styles.date}>
    <CalendarBlankIcon size={14} aria-hidden="true" />
    {dateTime ? <time dateTime={dateTime}>{display}</time> : <span>{display}</span>}
  </span>;
}

export function EsportsEditorialLink({ href, children, newTab }: { href: string; children: ReactNode; newTab?: boolean }) {
  return <Link className={styles.editorialLink} href={href} prefetch={false}
    target={newTab ? "_blank" : undefined} rel={newTab ? "noreferrer" : undefined}>
    <span>{children}</span><ArrowUpRightIcon aria-hidden="true" size={16} />
  </Link>;
}

export function EsportsSectionHeading({ id, children, action, level = 2 }: {
  id: string; children: ReactNode; action?: ReactNode; level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return <header className={styles.sectionHeader}>
    <Heading id={id}>{children}</Heading>
    {action}
  </header>;
}

export function EsportsSectionSkeleton({ label, variant = "events" }: { label: string; variant?: "events" | "news" }) {
  return <div className={variant === "news" ? styles.newsSkeleton : styles.skeletonGrid} role="status">
    <span className={styles.srOnly}>Loading {label}</span>
    {variant === "news" ? <>
      <SkeletonCard />
      <div className={styles.featureStack} aria-hidden="true"><SkeletonCard /><SkeletonCard /></div>
    </> : [0, 1, 2].map(index => <SkeletonCard key={index} />)}
  </div>;
}

function SkeletonCard() {
  return <div className={styles.skeletonCard} aria-hidden="true"><i /><i /><i /></div>;
}

export function EsportsNewsCard({ article, priority = false }: { article: ContentCard; priority?: boolean }) {
  return <article className={priority ? styles.lead : styles.featureCard} data-hero={priority && Boolean(article.hero) || undefined}>
    <Link href={article.path} prefetch={false}>
      {article.hero && <FrontPageImage key={article.hero.src} src={article.hero.src}
        sizes={priority ? "(max-width: 640px) 94vw, (max-width: 980px) 60vw, 45vw" : "(max-width: 640px) 46vw, (max-width: 980px) 34vw, 23vw"}
        credit={article.hero.credit} position={article.coverStyle?.objectPosition} priority={priority} />}
      <div className={styles.leadCopy}>
        <EsportsDateLabel label={articleDate.format(new Date(article.publishedAt))} dateTime={article.publishedAt} />
        <h3>{priority ? article.title : article.shortTitle ?? article.title}</h3>
        {priority && <p>{article.shortSummary ?? article.summary}</p>}
        {priority
          ? <span className={`${styles.editorialLink} ${styles.storyAction}`}><span>Read the story</span><ArrowRightIcon size={15} aria-hidden="true" /></span>
          : <ArrowUpRightIcon className={styles.cardArrow} size={16} aria-hidden="true" />}
      </div>
    </Link>
  </article>;
}

export const esportsFrontPageNews = cache(async () => workspaceCards(await publicWorkspace(), "news", "esports").slice(0, 3));

async function LatestNews() {
  const [lead, ...featured] = await esportsFrontPageNews();
  if (!lead) return <p className={styles.empty}>No esports articles have been published yet.</p>;
  return <div className={styles.newsGrid} data-has-featured={featured.length > 0}>
      <EsportsNewsCard article={lead} priority />
      {featured.length > 0 && <div className={styles.featureStack}>
        {featured.map(article => <EsportsNewsCard key={article.id} article={article} />)}
      </div>}
    </div>;
}

export function EsportsGameTag({ children }: { children: ReactNode }) {
  return <span className={styles.gameTag}>{children}</span>;
}

export function EsportsTournamentCard({ event, count }: { event: FrontPageEvent; count: number }) {
  const sizes = count === 1 ? "(max-width: 750px) 94vw, 700px"
    : `(max-width: 560px) 94vw, (max-width: 880px) 47vw, ${count === 2 ? "47vw" : "31vw"}`;
  return <li className={styles.eventCard} data-status={event.status.toLowerCase()}><Link href={event.href} prefetch={false}>
    {event.championArtwork ? <CompetitionChampionArtwork eventName={event.title} result={event.championArtwork} />
      : event.image ? <FrontPageImage key={event.image} src={event.image} credit={event.credit} contain={event.contain}
        position={event.position} sizes={sizes} />
        : <div className={styles.eventWithoutImage} aria-hidden="true"><span>{event.title}</span></div>}
    <div className={styles.eventTicket}>
      <span className={styles.eventStatus}>{event.status}</span>
      <EsportsGameTag>{esportsGames.find(game => game.id === event.game)?.label}</EsportsGameTag>
    </div>
    <div className={styles.eventCopy}>
      <h3>{event.title}</h3>
      {event.dates && <EsportsDateLabel label={event.dates} />}
      <ArrowUpRightIcon className={styles.cardArrow} size={17} aria-hidden="true" />
    </div>
  </Link></li>;
}

type EventView = "ongoing" | "upcoming" | "completed";

export const esportsFrontPageTournaments = cache(async () => frontPageEvents((await esportsPageData({ designPreview: true })).data));

export async function EsportsTournamentWatch() {
  const { ongoing, upcoming, completed } = await esportsFrontPageTournaments();
  const featured = [
    { label: "Ongoing", event: ongoing.find(event => event.image && !event.contain) ?? ongoing[0], icon: BroadcastIcon, empty: "No ongoing events listed." },
    { label: "Upcoming", event: upcoming[0], icon: CalendarBlankIcon, empty: "No upcoming events listed." },
    { label: "Latest result", event: completed[0], icon: FlagCheckeredIcon, empty: "No results published yet." },
  ];
  return <ul className={styles.watchList}>{featured.map(({ label, event, icon: Icon, empty }) => {
    const game = esportsGames.find(item => item.id === event?.game);
    const content = <div className={styles.watchCopy}>
      <div className={styles.watchMeta}>
        <span className={styles.watchStatus}><Icon size={14} aria-hidden="true" />{label}</span>
        {game && <span className={styles.watchGame}>{game.label}</span>}
      </div>
      {event ? <>
        <h3>{event.title}</h3>
        {event.dates && <EsportsDateLabel label={event.dates} />}
        <ArrowUpRightIcon className={styles.cardArrow} size={16} aria-hidden="true" />
      </> : <p className={styles.watchEmpty}>{empty}</p>}
    </div>;
    return <li key={label} data-status={event?.status.toLowerCase()}>
      {event ? <Link href={event.href} prefetch={false}>
        {event.image && <FrontPageImage src={event.image} credit={event.credit} contain={event.contain}
          position={event.position} sizes="(max-width: 640px) 36vw, 120px" />}
        {content}
      </Link> : content}
    </li>;
  })}</ul>;
}

export function EsportsInstagramPromo() {
  return <section className={styles.instagramPromo} aria-labelledby="esports-instagram-title">
    <div className={styles.instagramCopy}>
      <p className={styles.instagramHandle}>
        <span className={styles.instagramAvatar}>
          <EsportsArtworkImage src="/assets/esports/infirals-esports-instagram.webp" width={60} height={60} alt="" />
        </span>
        <span>@esports_infirals_</span>
      </p>
      <h2 id="esports-instagram-title">Catch us on Instagram</h2>
      <p>Follow us on Instagram for quick score updates between matches and results you can catch right in your feed.</p>
    </div>
    <EsportsEditorialLink href={esportsInstagramUrl} newTab>Follow on Instagram</EsportsEditorialLink>
  </section>;
}

const deskGameLogos: Partial<Record<GameId, string>> = {
  pubgm: "pubg-mobile-logo.webp",
  ffmax: "free-fire-max-logo.webp",
  pubg: "pubg-battlegrounds-logo.webp",
};

function GameDesks() {
  return <div className={styles.deskGroups}>{esportsPlatforms.map(platform => <div key={platform.label} className={styles.deskGroup}>
    <h3>{platform.label}</h3>
    <ul className={styles.deskGrid}>{esportsGames.filter(game => platform.games.includes(game.id)).map(game =>
      <li key={game.id} data-game={game.id}><Link href={esportsHref(game.id)} prefetch={false}>
        <div className={styles.deskArt}>
          <EsportsArtworkImage src={`/assets/esports/games/${deskGameLogos[game.id] ?? game.logo}`} alt="" fill unoptimized />
        </div>
        <div className={styles.deskLabel}><span>{game.label}</span><ArrowUpRightIcon size={15} aria-hidden="true" /></div>
      </Link></li>
    )}</ul>
  </div>)}</div>;
}

async function Tournaments({ eventView, page }: { eventView?: EventView; page: number }) {
  const { ongoing, upcoming, completed } = await esportsFrontPageTournaments();
  const sections = [
    { id: "ongoing", view: "ongoing", title: "Ongoing", events: ongoing, empty: "No ongoing tournaments in the published schedule.", action: "All ongoing events" },
    { id: "upcoming", view: "upcoming", title: "Upcoming", events: upcoming, empty: "No upcoming tournaments in the published schedule.", action: "All upcoming events" },
    { id: "results", view: "completed", title: "Recent results", events: completed, empty: "No completed tournaments in the published archive.", action: "Browse all results" },
  ] as const;
  return <div className={styles.eventSections}>{sections.filter(section => !eventView || eventView === section.view).map(section => {
    const pageSize = 12;
    const pageCount = Math.max(1, Math.ceil(section.events.length / pageSize));
    const currentPage = Math.min(page, pageCount);
    const visible = eventView ? section.events.slice((currentPage - 1) * pageSize, currentPage * pageSize) : section.events.slice(0, 3);
    const href = (number: number) => `/esports?events=${section.view}&page=${number}#esports-events`;
    return (
    <section key={section.id} id={section.id} className={styles.eventSection} data-status={section.view} aria-labelledby={`${section.id}-title`}>
      <EsportsSectionHeading id={`${section.id}-title`} level={3} action={
        <EsportsEditorialLink href={eventView ? "/esports#esports-events" : href(1)}>
          {eventView ? "All tournament sections" : section.action}
        </EsportsEditorialLink>
      }>{section.title}{" "}<span className={styles.eventCount}>{section.events.length} {section.events.length === 1 ? "event" : "events"}</span></EsportsSectionHeading>
      {visible.length ? <ul className={styles.eventGrid} data-featured={!eventView || undefined}>
        {visible.map(event => <EsportsTournamentCard key={event.href} event={event} count={visible.length} />)}
      </ul> : <p className={styles.empty}>{section.empty}</p>}
      {eventView && pageCount > 1 && <nav className={styles.pagination} aria-label="Tournament pages">
        {currentPage > 1 && <Link className={styles.editorialLink} href={href(currentPage - 1)} prefetch={false}><span>Previous page</span></Link>}
        <span>Page {currentPage} of {pageCount}</span>
        {currentPage < pageCount && <EsportsEditorialLink href={href(currentPage + 1)}>Next page</EsportsEditorialLink>}
      </nav>}
    </section>);
  })}</div>;
}

export function EsportsFrontPage({ eventView, page }: { eventView?: EventView; page: number }) {
  return <div className={styles.page} data-esports-home>
    <div className={styles.inner}>
      <h1 className={styles.srOnly}>Esports</h1>
      <div className={styles.editorialGrid}>
        <section id="esports-headlines" aria-labelledby="esports-headlines-title">
          <EsportsSectionHeading id="esports-headlines-title" action={<EsportsEditorialLink href="/news/esports">All esports news</EsportsEditorialLink>}>
            Latest news
          </EsportsSectionHeading>
          <Suspense fallback={<EsportsSectionSkeleton label="esports news" variant="news" />}><LatestNews /></Suspense>
        </section>
        <aside className={styles.watch} aria-labelledby="esports-watch-title">
          <EsportsSectionHeading id="esports-watch-title">Tournament watch</EsportsSectionHeading>
          <Suspense fallback={<div className={styles.watchSkeleton} role="status"><span className={styles.srOnly}>Loading tournament watch</span><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>}>
            <EsportsTournamentWatch />
          </Suspense>
        </aside>
      </div>
      {!eventView && <>
        <div className={styles.frameDivider} aria-hidden="true" />
        <div className={`${styles.frameSection} ${styles.promoSection}`}><EsportsInstagramPromo /></div>
        <div className={styles.frameDivider} aria-hidden="true" />
        <section className={styles.frameSection} aria-labelledby="game-desks-title">
          <EsportsSectionHeading id="game-desks-title">Browse by game</EsportsSectionHeading>
          <GameDesks />
        </section>
      </>}
      <div className={styles.frameDivider} aria-hidden="true" />
      <section id="esports-events" aria-labelledby="esports-events-title" className={styles.frameSection}>
        <EsportsSectionHeading id="esports-events-title">Tournaments</EsportsSectionHeading>
        <Suspense key={`${eventView ?? "overview"}:${page}`} fallback={<EsportsSectionSkeleton label="tournaments" />}>
          <Tournaments eventView={eventView} page={page} />
        </Suspense>
      </section>
    </div>
  </div>;
}
