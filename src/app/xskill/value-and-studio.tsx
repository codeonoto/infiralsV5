import {
  CalendarCheckIcon,
  ImageSquareIcon,
  SquaresFourIcon,
  TargetIcon,
} from "@phosphor-icons/react/dist/ssr";
import { DrawUnderlineLink } from "@/components/ui/draw-random-underline";
import { DualArrow } from "./chrome";
import { studyUrls } from "./study-links";
import styles from "./launch.module.css";

const DASHBOARD_TILES = [
  {
    id: "overview",
    title: "Daily desk overview",
    body: "Resume recent chapters, saved bookmarks, and favourite subjects in one calm view.",
    Icon: SquaresFourIcon,
    tone: "sky",
  },
  {
    id: "analytics",
    title: "Live topic analytics",
    body: "Track chapter progress, mock accuracy, and lower-scoring topics to revise next.",
    Icon: TargetIcon,
    tone: "violet",
  },
  {
    id: "trackers",
    title: "Sticky-note trackers",
    body: "Plan study, practice, PYQ, and revision blocks across your weekly grid or day view.",
    Icon: CalendarCheckIcon,
    tone: "coral",
  },
  {
    id: "share-cards",
    title: "Stationery share cards",
    body: "Export crisp 9:16, 1:1, or 16:9 PNG milestone cards across four paper themes.",
    Icon: ImageSquareIcon,
    tone: "rose",
  },
] as const;

export function ValueAndStudioSections() {
  return (
    <section
      id="why-xskill"
      className={styles.bentoSection}
      aria-labelledby="why-xskill-heading"
    >
      <div className={styles.bentoContainer}>
        <div className={styles.bentoHeader} data-launch-heading>
          <h2 id="why-xskill-heading" className={styles.bentoDisplayTitle}>
            Your whole study week,
            <br />
            <em className={styles.editorialItalicAccent}>mapped in one studio.</em>
          </h2>
          <p className={styles.bentoLead}>
            Overview, live analytics, sticky-note trackers, and stationery share cards inside your personal xSkill dashboard.
          </p>
          <DrawUnderlineLink
            className={`${styles.perkHeroAction} ${styles.bentoActionLink}`}
            href={studyUrls.studio}
            target="_blank"
            rel="noopener noreferrer"
            label="Open Study Studio"
            leading={(
              <span className={styles.perkActionIcon} aria-hidden="true">
                <SquaresFourIcon size={18} weight="duotone" />
              </span>
            )}
            trailing={<DualArrow size={15} />}
          />
        </div>

        <div className={styles.bentoGrid} data-launch-stagger>
          {DASHBOARD_TILES.map(({ id, title, body, Icon, tone }) => (
            <article key={id} className={styles.bentoCard}>
              <span className={styles.bentoCircleIcon} data-tone={tone} aria-hidden="true">
                <Icon size={22} weight="fill" />
              </span>
              <h3 className={styles.bentoTitle}>{title}</h3>
              <p className={styles.bentoBody}>{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
