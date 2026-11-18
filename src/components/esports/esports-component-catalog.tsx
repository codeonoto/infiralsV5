import type { ReactNode } from "react";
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
import front from "./esports-front-page.module.css";
import styles from "./esports-component-catalog.module.css";

const sections = [
  { id: "navigation", label: "Buttons and tooltips" },
  { id: "tags", label: "Tags and dates" },
  { id: "cards", label: "Sections and cards" },
] as const;

function Sample({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  return <article id={id} className={styles.sample} aria-labelledby={`${id}-name`}>
    <h3 id={`${id}-name`}><code>{name}</code></h3>
    <div className={styles.preview}>{children}</div>
  </article>;
}

export async function EsportsComponentCatalog() {
  const [[article], { completed, ongoing, upcoming }] = await Promise.all([esportsFrontPageNews(), esportsFrontPageTournaments()]);
  const event = completed.find(item => item.image) ?? ongoing[0] ?? upcoming[0] ?? completed[0];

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
          {article ? <EsportsNewsCard article={article} /> : <p>No published esports news to preview.</p>}
        </Sample>
        <Sample id="tournament-card" name="EsportsTournamentCard">
          {event ? <ul className={front.eventGrid}><EsportsTournamentCard event={event} count={1} /></ul> : <p>No published tournament to preview.</p>}
        </Sample>
        <Sample id="tournament-watch" name="EsportsTournamentWatch"><EsportsTournamentWatch /></Sample>
        <Sample id="instagram-promo" name="EsportsInstagramPromo"><EsportsInstagramPromo /></Sample>
      </div>
    </section>
  </div>;
}
