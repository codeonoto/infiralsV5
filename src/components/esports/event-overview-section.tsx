"use client";

import { useId, type ReactNode } from "react";
import { ArrowUpRightIcon, CaretDownIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import s from "./event-overview-section.module.css";

export function EventOverviewHeading({ title, id, detail, action }: { title: string; id?: string; detail?: ReactNode; action?: ReactNode }) {
  return <header className={s.heading}>
    <h2 id={id}>{title}</h2>
    {(detail || action) && <div className={s.tools}>{detail && <span className={s.detail}>{detail}</span>}{action}</div>}
  </header>;
}

export function EventOverviewPanel({ title, detail, action, children }: { title: string; detail?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  const titleId = useId();
  return <section className={s.panel} aria-labelledby={titleId}>
    <EventOverviewHeading title={title} id={titleId} detail={detail} action={action}/>
    {children}
  </section>;
}

export function EventSources({ sources, facts, children }: {
  sources: readonly { label: string; url: string }[];
  facts?: readonly [label: string, value: ReactNode][];
  children?: ReactNode;
}) {
  return <details className={`${s.panel} ${s.sources}`}>
    <summary className={s.heading}><span><ShieldCheckIcon weight="duotone" size={22} aria-hidden="true"/>Sources &amp; event record</span>
      <CaretDownIcon className={s.caret} size={17} aria-hidden="true"/>
    </summary>
    {facts?.length ? <dl className={s.sourceFacts}>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
    {children}
    {sources.length > 0 && <ul className={s.sourceLinks}>{sources.map(({label,url}, index) => <li key={`${url}:${index}`}>
      <a href={url} target="_blank" rel="noreferrer"><span>{label}</span><ArrowUpRightIcon size={16} aria-hidden="true"/></a>
    </li>)}</ul>}
  </details>;
}
