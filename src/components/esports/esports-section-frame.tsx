import { useId, type ReactNode } from "react";
import s from "./esports-section-frame.module.css";

export function EsportsFrameDivider() {
  return <div className={s.divider} aria-hidden="true" data-esports-frame-divider />;
}

export function EsportsSectionFrame({ title, children, action }: {
  title: string; children: ReactNode; action?: ReactNode;
}) {
  const titleId = useId();
  return <section className={s.frame} aria-labelledby={titleId} data-esports-section-frame>
    <header className={s.header}>
      <h1 id={titleId}>{title}</h1>
      {action}
    </header>
    <EsportsFrameDivider />
    {children}
  </section>;
}
