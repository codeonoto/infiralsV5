"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./activitygraph.module.css";

export type ActivityGraphItem = { label: string; value: number };

/** Horizontal version of the supplied mini-chart, with focus and touch equivalents. */
export function ActivityGraph({ data, className, onAddGame, reduceEffects = false }: {
  data: ActivityGraphItem[];
  className?: string;
  onAddGame?: () => void;
  reduceEffects?: boolean;
}) {
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const activeIndex = data.findIndex(item => item.label === activeLabel);
  const active = data[activeIndex];
  const maximum = Math.max(1, ...data.map(item => Math.max(0, item.value)));

  return <section className={cn(styles.graph, className)} data-reduce-effects={reduceEffects} aria-label="Game category graph">
    <div className={styles.header}><h2>Game categories</h2><output aria-live="polite">{active ? <>{active.value}<small>%</small></> : <span className={styles.idle}>{data.length} types</span>}</output></div>
    {data.length === 0 ? <div className={styles.empty}><p>Add a game to see your category graph.</p>{onAddGame && <button type="button" onClick={onAddGame}>Add a game</button>}</div> : <div className={styles.rows} onMouseLeave={() => setActiveLabel(null)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveLabel(null); }}>
      {data.map((item, index) => <button type="button" key={item.label} className={styles.row} data-active={activeIndex === index} data-neighbor={activeIndex >= 0 && Math.abs(activeIndex - index) === 1} data-muted={activeIndex >= 0 && Math.abs(activeIndex - index) > 1} aria-label={`${item.label}: ${item.value}%`} aria-pressed={activeIndex === index} onMouseEnter={() => setActiveLabel(item.label)} onFocus={() => setActiveLabel(item.label)} onClick={() => setActiveLabel(item.label)}>
        <span className={styles.label}>{item.label}</span><span className={styles.track}><span className={styles.bar} style={{ width: `${Math.max(0, item.value) / maximum * 100}%` }} /></span><span className={styles.tooltip}>{item.value}%</span>
      </button>)}
    </div>}
  </section>;
}
