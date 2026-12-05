import styles from "./esports-content-skeleton.module.css";

export function EsportsContentSkeleton({ label, variant = "fields" }: {
  label: string; variant?: "cards" | "fields" | "table" | "feed";
}) {
  if (variant === "cards") return <div className={styles.grid} data-esports-skeleton="cards" aria-busy="true">
    <span className={styles.srOnly} role="status">{label}</span>
    {Array.from({ length: 3 }, (_, index) => <div key={index} className={styles.card} aria-hidden="true">
      <span className={styles.artwork}/><div className={styles.lines}><i/><i/><i/></div>
    </div>)}
  </div>;
  if (variant === "feed") return <div className={styles.feed} data-esports-skeleton="feed" aria-busy="true">
    <span className={styles.srOnly} role="status">{label}</span>
    <div className={styles.card} aria-hidden="true"><div className={styles.lines}><i/></div><span className={styles.artwork}/></div>
    <div className={styles.card} aria-hidden="true"><div className={styles.lines}><i/><i/><i/><i/></div></div>
  </div>;
  return <div className={styles.card} data-esports-skeleton={variant} aria-busy="true">
    <span className={styles.srOnly} role="status">{label}</span>
    <div className={styles.lines} aria-hidden="true">
      {Array.from({ length: variant === "table" ? 5 : 3 }, (_, index) => <i key={index}/>)}
    </div>
  </div>;
}
