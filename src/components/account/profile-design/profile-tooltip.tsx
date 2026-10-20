"use client";

import { cloneElement, useState, useSyncExternalStore, type ReactElement } from "react";
import { Popover, Tooltip } from "radix-ui";
import styles from "./profile-overlay.module.css";

const touchQuery = "(max-width: 767px), (hover: none), (pointer: coarse)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(touchQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const isTouch = () => window.matchMedia(touchQuery).matches;
const serverSnapshot = () => false;

/** Hover/focus on desktop; a dismissible tap popover on touch devices. */
export function ProfileTooltip({ trigger, children, side = "top", align = "end" }: { trigger: ReactElement; children: ReactElement; side?: "top" | "bottom"; align?: "start" | "center" | "end" }) {
  const touch = useSyncExternalStore(subscribe, isTouch, serverSnapshot);
  const [mode, setMode] = useState("light");
  const child = children as ReactElement<{className?: string; "data-profile-theme"?: string}>;
  const content = cloneElement(child,{className:`${child.props.className || ""} ${styles.surface}`,"data-profile-theme":child.props["data-profile-theme"] || mode});
  const opened = (open: boolean) => { if (open) setMode(document.querySelector<HTMLElement>("[data-profile-theme]")?.dataset.profileTheme || "light"); };
  if (touch) return <Popover.Root onOpenChange={opened}><Popover.Trigger asChild>{trigger}</Popover.Trigger><Popover.Portal><Popover.Content asChild side={side} align={align} sideOffset={8} collisionPadding={16} onOpenAutoFocus={event => event.preventDefault()}>{content}</Popover.Content></Popover.Portal></Popover.Root>;
  return <Tooltip.Provider delayDuration={200}><Tooltip.Root onOpenChange={opened}><Tooltip.Trigger asChild>{trigger}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content asChild side={side} align={align} sideOffset={8} collisionPadding={16}>{content}</Tooltip.Content></Tooltip.Portal></Tooltip.Root></Tooltip.Provider>;
}
