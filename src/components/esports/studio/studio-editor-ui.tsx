"use client";

import { cloneElement, isValidElement, useId, useRef, type ButtonHTMLAttributes, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { CaretDownIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { EsportsSectionHeading } from "../esports-section-heading";
import { EsportsTooltip } from "../esports-tooltip";
import control from "./studio-navigation-control.module.css";
import styles from "./studio-editor-ui.module.css";

export function StudioEditorButton({ emphasis = "secondary", tooltip, iconOnly, className, children, type = "button", ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { emphasis?: "primary" | "secondary" | "danger"; tooltip?: string; iconOnly?: boolean }) {
  const button = <button {...props} type={type} className={[control.control, className].filter(Boolean).join(" ")}
    data-studio-action="" data-icon-only={iconOnly || undefined} data-emphasis={emphasis}>{children}</button>;
  return tooltip && !props.disabled ? <EsportsTooltip content={tooltip}>{button}</EsportsTooltip> : button;
}

export function StudioFilePicker({ label, accept, onFile, disabled }: {
  label: string; accept: string; onFile: (file: File) => void | Promise<void>; disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return <>
    <StudioEditorButton disabled={disabled} onClick={() => input.current?.click()}>
      <UploadSimpleIcon size={16} aria-hidden="true"/>{label}
    </StudioEditorButton>
    <input ref={input} hidden type="file" aria-label={label} accept={accept} disabled={disabled} onChange={event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (file) void onFile(file);
    }}/>
  </>;
}

export function StudioEditorToggle({ label, checked, onChange, disabled }: {
  label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
}) {
  return <label className={styles.toggle}>
    <span>{label}</span>
    <span className={styles.toggleControl}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={event => onChange(event.currentTarget.checked)}/>
      <span className={styles.toggleTrack} aria-hidden="true"/>
    </span>
  </label>;
}

export function StudioEditorHeading({ id, title, actions }: { id: string; title: string; actions?: ReactNode }) {
  return <div className={styles.heading}>
    <EsportsSectionHeading id={id} level={3} action={actions && <div className={styles.actions}>{actions}</div>}>{title}</EsportsSectionHeading>
  </div>;
}

export function StudioEditorSection({ id, title, actions, children, className, tone }: {
  id: string; title: string; actions?: ReactNode; children: ReactNode; className?: string; tone?: string;
}) {
  return <section className={[styles.section, className].filter(Boolean).join(" ")} aria-label={title + " editor"} data-tone={tone} data-studio-editor-surface="">
    <StudioEditorHeading id={id} title={title} actions={actions}/>
    <div className={styles.sectionBody}>{children}</div>
  </section>;
}

export function StudioEditorCard({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  const id = useId();
  return <section className={styles.card} aria-labelledby={title ? id : undefined}>
    {(title || actions) && <header className={styles.cardHeader}>
      {title && <h4 id={id}>{title}</h4>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>}
    <div className={styles.cardBody}>{children}</div>
  </section>;
}

export function StudioEditorDetails({ title, children, onToggle }: {
  title: string; children: ReactNode; onToggle?: (open: boolean) => void;
}) {
  return <details className={[styles.card, styles.details].join(" ")} onToggle={event => onToggle?.(event.currentTarget.open)}>
    <summary className={styles.cardHeader}><strong>{title}</strong><CaretDownIcon size={17} aria-hidden="true"/></summary>
    <div className={styles.cardBody}>{children}</div>
  </details>;
}

export function StudioEditorCardGrid({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={styles.cardGrid} data-wide={wide || undefined}>{children}</div>;
}

export function StudioEditorFacts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <dl className={styles.facts}>{items.map(({ label, value }) => <div key={label}>
    <dt>{label}</dt><dd>{value ?? "—"}</dd>
  </div>)}</dl>;
}

export function StudioEditorTable({ label, className, children, ...props }: ComponentPropsWithoutRef<"div"> & { label: string }) {
  return <div {...props} className={[styles.table, className].filter(Boolean).join(" ")} role="region" aria-label={label} tabIndex={0}>{children}</div>;
}

export function StudioEditorFields({ children }: { children: ReactNode }) {
  return <div className={styles.fields}>{children}</div>;
}

export function StudioEditorField({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  const id = useId();
  const control = isValidElement<{ id?: string; "aria-describedby"?: string }>(children) ? children : null;
  const controlId = control?.props.id ?? id;
  const hintId = hint ? id + "-hint" : undefined;
  const description = [control?.props["aria-describedby"], hintId].filter(Boolean).join(" ") || undefined;
  return <div className={styles.field} data-wide={wide || undefined}>
    <label htmlFor={controlId}>{label}</label>
    {control ? cloneElement(control, {id: controlId, "aria-describedby": description}) : children}
    {hint && <small id={hintId}>{hint}</small>}
  </div>;
}

export function StudioEditorNotice({ children, error }: { children: ReactNode; error?: boolean }) {
  return <p className={styles.notice} data-error={error || undefined} role={error ? "alert" : "status"}>{children}</p>;
}
