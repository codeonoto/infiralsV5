"use client";

import type { ReactNode } from "react";
import styles from "./profile-visitor-empty.module.css";

export function ProfileVisitorEmpty({ title, message, icon }: { title: string; message: string; icon: ReactNode }) {
  return <div className={styles.empty} data-profile-visitor-empty="true"><span className={styles.icon} aria-hidden="true">{icon}</span><h2>{title}</h2><p>{message}</p></div>;
}
