"use client";

import { useState } from "react";
import { ArrowUpRightIcon, CheckIcon, LinkSimpleIcon } from "@phosphor-icons/react";
import s from "./esports-report-actions.module.css";

export function EsportsShareLink({ href, label, className }: { href: string; label: string; className?: string }) {
  const [copied, setCopied] = useState("");
  const [fallback, setFallback] = useState("");
  const classes = `${s.action} ${className ?? ""}`;
  if (fallback === href) return <a className={classes} href={href}>
    Open share link<ArrowUpRightIcon size={16} aria-hidden="true"/></a>;
  const done = copied === href;
  return <button className={classes} type="button" data-copied={done || undefined} onClick={async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, location.origin).href);
      setCopied(href);
    } catch { setFallback(href); }
  }}>{done ? <CheckIcon size={15} aria-hidden="true"/> : <LinkSimpleIcon size={15} aria-hidden="true"/>}
    <span className={s.shareLabel}><span className={s.shareSize} aria-hidden="true">{label}</span><span aria-live="polite">{done ? "Link copied" : label}</span></span>
  </button>;
}
