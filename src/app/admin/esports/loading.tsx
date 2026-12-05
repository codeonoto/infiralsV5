import { EsportsContentSkeleton } from "@/components/esports/esports-content-skeleton";
import styles from "@/components/esports/esports-front-page.module.css";

export default function Loading() {
  return <div className={styles.page}><div className={styles.inner}>
    <EsportsContentSkeleton label="Loading Studio events" variant="cards"/>
  </div></div>;
}
