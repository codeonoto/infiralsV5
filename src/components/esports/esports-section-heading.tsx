import type { ReactNode } from "react";
import styles from "./esports-front-page.module.css";

export function EsportsSectionHeading({ id, children, action, level = 2 }: {
  id: string; children: ReactNode; action?: ReactNode; level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return <header className={styles.sectionHeader}>
    <Heading id={id}>{children}</Heading>
    {action}
  </header>;
}
