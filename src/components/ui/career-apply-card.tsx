import { ArrowRightIcon, CheckIcon, GlobeIcon, CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr";
import { careerApplyHref, careerDetails, type CareerRole } from "@/content/careers";
import styles from "@/app/careers/page.module.css";

export function CareerApplyCard({ role }: { role: CareerRole }) {
  return <aside className={styles.applicationCard} aria-label="Apply for this role">
    <div className={styles.cardHeading}><span className={styles.cardLabel}>INFIRALS · {role.team}</span><h2>Apply for this role</h2><p>Bring your experience, your ideas, and a few examples of your work.</p></div>
    <div className={styles.cardAction}><strong>{role.title}</strong><a href={careerApplyHref(role)} className={styles.cardButton}>Apply by email<ArrowRightIcon size={20} aria-hidden="true"/></a><div className={styles.cardBadges}><span><GlobeIcon size={15} aria-hidden="true"/>Remote</span><span><CalendarBlankIcon size={15} aria-hidden="true"/>Jan–Apr 2027</span></div></div>
    <div className={styles.cardSkills}><h3>Skills you will use</h3><ul>{careerDetails[role.slug].skills.map(skill => <li key={skill}><CheckIcon size={15} weight="bold" aria-hidden="true"/>{skill}</li>)}</ul></div>
    <div className={styles.cardFoot}>Include your portfolio or relevant work examples.</div>
  </aside>;
}
