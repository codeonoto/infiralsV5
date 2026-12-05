import Image from "next/image";
import styles from "./bgmi-live-feed.module.css";

export function EsportsWinMark({ booyah = false }: { booyah?: boolean }) {
  return booyah
    ? <Image src="/assets/esports/booyah.png" alt="" width={26} height={26} unoptimized aria-hidden="true"/>
    : <span className={styles.chicken} aria-hidden="true">
      <Image src="/dev/esports-artwork/chicken?v=oracle-20261027" alt="" width={32} height={32} unoptimized/>
    </span>;
}

export function StandingsWinCount({ wins, booyah = false }: { wins: number; booyah?: boolean }) {
  if (wins <= 0) return <span className={styles.wwcdValue}>0</span>;
  const label = booyah ? "Booyah" : "chicken dinner";
  return <span className={styles.wwcdValue} role="img" aria-label={`${wins} ${label}${wins === 1 ? "" : "s"}`}>
    <EsportsWinMark booyah={booyah}/>
    <span aria-hidden="true">× {wins}</span>
  </span>;
}
