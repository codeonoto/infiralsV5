"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Tooltip } from "radix-ui";
import styles from "./esports-sidebar.module.css";

export function EsportsUtilityLink({ href, label, active, children }: {
  href: string; label: string; active?: boolean; children: ReactNode;
}) {
  return <Tooltip.Provider delayDuration={300}>
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Link className={styles.utilityLink} href={href} prefetch={false}
          aria-label={label} aria-current={active ? "page" : undefined}>{children}</Link>
      </Tooltip.Trigger>
      <Tooltip.Content className={styles.utilityTooltip} side="bottom" sideOffset={8} collisionPadding={10}>
        {label}
      </Tooltip.Content>
    </Tooltip.Root>
  </Tooltip.Provider>;
}
