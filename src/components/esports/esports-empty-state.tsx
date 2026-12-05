import { ArchiveBoxIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import s from "./esports-empty-state.module.css";

export function EsportsEmptyState({ title, description, icon, action, compact = false, announce = false }: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  announce?: boolean;
}) {
  return <div className={s.state} data-esports-empty-state data-compact={compact || undefined}>
    <span className={s.mark} aria-hidden="true">{icon ?? <ArchiveBoxIcon size={24} weight="duotone"/>}</span>
    <div className={s.content}>
      <div role={announce ? "status" : undefined}>
        <strong>{title}</strong>
        {description && <p>{description}</p>}
      </div>
      {action && <div className={s.actions}>{action}</div>}
    </div>
  </div>;
}
