import type { ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";
import s from "./competition-match-sheet.module.css";

export function EsportsReportHeader({ title, name, context, children, onClose }: {
  title: string; name: string; context: string; children?: ReactNode; onClose: () => void;
}) {
  return <header className={s.heading}>
    <div className={s.title}><p className={s.eventContext}>{context}</p><div className={s.matchIdentity}>
      <h2 id={title} tabIndex={-1}>{name}</h2>
    </div>{children}</div>
    <button type="button" className={s.close} aria-label="Close report" onClick={onClose}><XIcon size={20} aria-hidden="true"/></button>
  </header>;
}
