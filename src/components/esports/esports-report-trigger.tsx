import type { ReactNode } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import s from "./esports-report-trigger.module.css";

export function EsportsReportTrigger({ children, onClick, label }: {
  children: ReactNode; onClick: () => void; label?: string;
}) {
  return <button className={s.trigger} type="button" aria-haspopup="dialog" aria-label={label} onClick={onClick}>
    <span>{children}</span><ArrowUpRightIcon size={13} aria-hidden="true"/>
  </button>;
}
