import { Suspense, type ReactNode } from "react";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr";
import { EsportsNotificationMenuPreview, EsportsThemeSwitcherPreview } from "./esports-account-controls";
import {
  EsportsDateLabel, EsportsEditorialLink, EsportsGameTag, EsportsInstagramPromo, EsportsNewsCard,
  EsportsSectionHeading, EsportsSectionSkeleton, EsportsTournamentCard, EsportsTournamentWatch,
  esportsFrontPageNews, esportsFrontPageTournaments,
} from "./esports-front-page";
import { EsportsLocalClock } from "./esports-local-clock";
import { EsportsHubLinks } from "./esports-sidebar";
import { EsportsUtilityLink } from "./esports-utility-link";
import { EventCustomTags } from "./event-custom-tags";
import { EventStatusBadge } from "./event-status-badge";
import { StudioComponentPreview } from "./studio/studio-component-preview";
import { StudioRosterCard } from "./studio/studio-roster-card";
import { StudioEditorButton, StudioEditorCard, StudioEditorFacts } from "./studio/studio-editor-ui";
import { competitionRoster } from "@/lib/esports/competition-roster";
import { projectCompetitionForTab } from "@/lib/esports/competition-tab-projection";
import { stagedEvent } from "@/lib/esports/staged-event-server";
import front from "./esports-front-page.module.css";
import styles from "./esports-component-catalog.module.css";

const sections = [
  { id: "navigation", label: "Buttons and tooltips" },
  { id: "tags", label: "Tags and dates" },
  { id: "cards", label: "Sections and cards" },
  { id: "studio", label: "Studio editor" },
] as const;

function Sample({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  return <article id={id} className={styles.sample} aria-labelledby={`${id}-name`}>
    <h3 id={`${id}-name`}><code>{name}</code></h3>
    <div className={styles.preview}>{children}</div>
  </article>;
}

async function NewsCardPreview() {
  const [article] = await esportsFrontPageNews();
  return article ? <EsportsNewsCard article={article} /> : <p>No published esports news to preview.</p>;
}

export async function EsportsComponentCatalog() {
  const [{ completed, ongoing, upcoming }, studioEvent] = await Promise.all([
    esportsFrontPageTournaments(), stagedEvent("/esports/bgmi/events/bmsd-2026", false),
  ]);
  const event = completed.find(item => item.image) ?? ongoing[0] ?? upcoming[0] ?? completed[0];
  const competition = studioEvent?.kind === "publication" ? studioEvent.competition.published : undefined;
  const match = competition?.brMatches.at(-1);
  const studioTeam = competition?.teams.find(team => team.roster.length);
  const winner = match?.results.find(result => result.placement === 1);

  return <div className={`${front.page} ${styles.catalog}`}>
    <header className={styles.intro}>
      <h1>Esports Components</h1>
      <p>Preview the components used in Esports. Use the top bar to check each one in light, dark or with a different accent color.</p>
      <nav aria-label="Component categories">
        {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.label}</a>)}
      </nav>
    </header>

    <section id="navigation" aria-labelledby="navigation-heading" className={styles.section}>
      <h2 id="navigation-heading">{sections[0].label}</h2>
      <div className={styles.grid}>
        <Sample id="utility-link" name="EsportsUtilityLink">
          <div className={styles.row}>
            <EsportsUtilityLink href="/esports/about" label="Esports Team Plans"><InfoIcon size={17} aria-hidden="true" /></EsportsUtilityLink>
            <p>Hover or focus the icon to show its tooltip.</p>
          </div>
        </Sample>
        <Sample id="hub-links" name="EsportsHubLinks"><EsportsHubLinks active="News" /></Sample>
        <Sample id="editorial-link" name="EsportsEditorialLink"><EsportsEditorialLink href="/news/esports">All esports news</EsportsEditorialLink></Sample>
        <Sample id="local-clock" name="EsportsLocalClock"><EsportsLocalClock /></Sample>
        <Sample id="notification-menu" name="ProfileNotificationBell">
          <EsportsNotificationMenuPreview />
        </Sample>
        <Sample id="theme-switcher" name="EsportsThemeSwitcher"><div className={styles.row}><EsportsThemeSwitcherPreview /></div></Sample>
      </div>
    </section>

    <section id="tags" aria-labelledby="tags-heading" className={styles.section}>
      <h2 id="tags-heading">{sections[1].label}</h2>
      <div className={styles.grid}>
        <Sample id="event-status" name="EventStatusBadge">
          <div className={styles.row}>
            <EventStatusBadge status="Ongoing" live />
            {["Ongoing", "Upcoming", "Completed", "Cancelled", "Unverified"].map(status => <EventStatusBadge key={status} status={status} />)}
          </div>
        </Sample>
        <Sample id="custom-tag" name="EventCustomTags">
          <EventCustomTags tags={[{ label: "Qualifiers", color: "#215da2" }, { label: "Finals", color: "#8b61b2" }]} />
        </Sample>
        <Sample id="game-tag" name="EsportsGameTag"><EsportsGameTag>BGMI</EsportsGameTag></Sample>
        {event?.dates && <Sample id="date-label" name="EsportsDateLabel"><EsportsDateLabel label={event.dates} /></Sample>}
      </div>
    </section>

    <section id="cards" aria-labelledby="cards-heading" className={styles.section}>
      <h2 id="cards-heading">{sections[2].label}</h2>
      <div className={styles.grid}>
        <Sample id="section-heading" name="EsportsSectionHeading">
          <EsportsSectionHeading id="sample-news-heading"
            action={<EsportsEditorialLink href="/news/esports">All esports news</EsportsEditorialLink>}>Latest news</EsportsSectionHeading>
        </Sample>
        <Sample id="section-skeleton" name="EsportsSectionSkeleton"><EsportsSectionSkeleton label="tournaments" /></Sample>
        <Sample id="news-card" name="EsportsNewsCard">
          <Suspense fallback={<EsportsSectionSkeleton label="esports news" variant="news" />}>
            <NewsCardPreview />
          </Suspense>
        </Sample>
        <Sample id="tournament-card" name="EsportsTournamentCard">
          {event ? <ul className={front.eventGrid}><EsportsTournamentCard event={event} count={1} /></ul> : <p>No published tournament to preview.</p>}
        </Sample>
        <Sample id="tournament-watch" name="EsportsTournamentWatch"><EsportsTournamentWatch /></Sample>
        <Sample id="instagram-promo" name="EsportsInstagramPromo"><EsportsInstagramPromo /></Sample>
      </div>
    </section>
    <section id="studio" aria-labelledby="studio-heading" className={styles.section}>
      <h2 id="studio-heading">{sections[3].label}</h2>
      <Sample id="studio-editor-fields" name="Studio editor controls, cards and dialogs">
        <StudioComponentPreview game={competition?.game ?? event?.game} eventName={competition?.name ?? event?.title}
          eventStatus={competition?.status ?? event?.status} competition={competition && projectCompetitionForTab(competition,"format")} match={match && {
            number:match.number, map:match.map, teamCount:match.results.length, date:match.startsAt,
            winner:competition?.teams.find(team => team.id === winner?.teamId)?.name,
            logo:winner ? competition?.media?.teamLogos?.[winner.teamId] : undefined, points:winner?.points, elims:winner?.eliminations,
          }}/>
      </Sample>
      {studioTeam && competition && <Sample id="studio-roster-card" name="Studio roster card and event facts">
        <div className={styles.grid}>
          <StudioRosterCard name={studioTeam.name} code={studioTeam.code} logo={competition.media?.teamLogos?.[studioTeam.id]}
            players={competitionRoster(studioTeam)} actions={<StudioEditorButton disabled>Edit team</StudioEditorButton>}/>
          <StudioEditorCard title="Event counts"><StudioEditorFacts items={[
            {label:"Registered teams",value:competition.teams.length},
            {label:"Recorded scorecards",value:competition.brMatches.length},
          ]}/></StudioEditorCard>
        </div>
      </Sample>}
    </section>
  </div>;
}
