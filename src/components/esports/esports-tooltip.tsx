"use client";

import type { ReactElement } from "react";
import { Tooltip } from "radix-ui";
import styles from "./esports-sidebar.module.css";

export function EsportsTooltip({ content, children }: { content: string; children: ReactElement }) {
  return <Tooltip.Provider delayDuration={300}>
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Content className={styles.utilityTooltip} side="bottom" sideOffset={8} collisionPadding={12}>
        {content}
      </Tooltip.Content>
    </Tooltip.Root>
  </Tooltip.Provider>;
}
