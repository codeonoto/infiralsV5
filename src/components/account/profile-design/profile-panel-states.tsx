"use client";

import { Plus } from "@phosphor-icons/react";
import styles from "./profile-panel-states.module.css";

export function ProfileEmptyContent({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return <div className={styles.empty} data-profile-empty="true"><h2>{title}</h2><button onClick={onAction}><Plus size={15} aria-hidden="true" />{action}</button></div>;
}

export function ProfileLoadingIndicator({ reduceEffects = false, label = "Loading…", compact = false }: { reduceEffects?: boolean; label?:string; compact?:boolean }) {
  return <div className={styles.loading} data-profile-loader data-compact={compact} data-reduce-effects={reduceEffects} role="status" aria-live="polite" aria-busy="true">
    <span className={styles.bufferRing} aria-hidden="true" />
    <span className={styles.loadingLabel}>{label}</span>
  </div>;
}