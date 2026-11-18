import type { CompetitionChampionArtworkData } from "@/lib/esports/competition-schedule";
import { EventLogo } from "./event-logo";
import styles from "./competition-champion-artwork.module.css";

export function CompetitionChampionArtwork({ eventName, result, detail = false }: {
  eventName: string;
  result: CompetitionChampionArtworkData;
  detail?: boolean;
}) {
  const credit = result.logoSrc ? "Result and team logo via PlayMobile" : "Result via PlayMobile";
  return <div className={styles.artwork} data-champion-artwork={result.champion} data-detail={detail || undefined}>
    <div className={styles.inner}>
      {result.logoSrc && <div className={styles.logo}>
        <EventLogo src={result.logoSrc} alt="" width={144} height={144} sizes="144px" eager={detail} />
      </div>}
      <div className={styles.copy}>
        <span className={styles.event}>{eventName}</span>
        <span className={styles.label}>Champion</span>
        <strong>{result.champion}</strong>
      </div>
    </div>
    {detail
      ? <a className={styles.credit} href={result.source} target="_blank" rel="noreferrer">{credit}</a>
      : <small className={styles.credit}>{credit}</small>}
  </div>;
}
