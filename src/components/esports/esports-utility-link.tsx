"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { EsportsTooltip } from "./esports-tooltip";
import styles from "./esports-sidebar.module.css";

export function EsportsUtilityLink({ href, label, active, children }: {
  href: string; label: string; active?: boolean; children: ReactNode;
}) {
  return <EsportsTooltip content={label}>
    <Link className={styles.utilityLink} href={href} prefetch={false}
      aria-label={label} aria-current={active ? "page" : undefined}>{children}</Link>
  </EsportsTooltip>;
}
