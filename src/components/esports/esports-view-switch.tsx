"use client";

import { useRef } from "react";
import { EyeIcon } from "@phosphor-icons/react";
import type { EsportsPageView } from "@/lib/esports/section-navigation";
import s from "./esports-view-switch.module.css";

export function EsportsViewSwitch({ mode, onChange }: {
  mode: EsportsPageView;
  onChange: (mode: EsportsPageView) => void;
}) {
  const viewMenu = useRef<HTMLDetailsElement>(null);
  function closeMenu() {
    if (!viewMenu.current) return;
    viewMenu.current.open = false;
    viewMenu.current.querySelector("summary")?.focus();
  }
  return <div className={s.controls} onKeyDown={event => { if (event.key === "Escape" && viewMenu.current?.open) closeMenu(); }}>
    <details ref={viewMenu} className={s.overlay}>
      <summary aria-label="Page view"><EyeIcon size={17} aria-hidden="true" /><span>Page view</span></summary>
      <div className={s.options} role="group" aria-label="Page view options">
        <button type="button" role="switch" aria-checked={mode !== "empty"} aria-label="Live feed" onClick={() => { onChange(mode === "empty" ? "data" : "empty"); closeMenu(); }}><span>Live feed {mode === "empty" ? "off" : "on"}</span><span className={s.toggle} data-on={mode !== "empty"}><span /></span></button>
      </div>
    </details>
  </div>;
}
