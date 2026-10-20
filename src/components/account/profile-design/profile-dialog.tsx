"use client";

import { useCallback, type ComponentProps } from "react";
import { Dialog } from "radix-ui";
import styles from "./profile-dialog.module.css";

/** Shared Edit Game surface; individual editors retain their own layout and behavior. */
export function ProfileDialogContent({ className = "", ...props }: ComponentProps<typeof Dialog.Content>) {
  const paint = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const main = document.querySelector<HTMLElement>("main[data-profile-theme]");
    if (!main) return;
    node.dataset.profileTheme = main.dataset.profileTheme;
    const theme = getComputedStyle(main);
    for (const key of ["--font-profile-card", "--profile-control-bg", "--profile-control-border", "--profile-accent", "--profile-muted"]) {
      const value = theme.getPropertyValue(key);
      if (value.trim()) node.style.setProperty(key, value);
    }
  }, []);
  return <Dialog.Content {...props} ref={paint} className={`${className} ${styles.surface}`} />;
}

export function ProfileDialogOverlay({ className = "", ...props }: ComponentProps<typeof Dialog.Overlay>) {
  return <Dialog.Overlay {...props} className={`${className} ${styles.overlay}`} />;
}
