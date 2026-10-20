"use client";

import type { CSSProperties } from "react";
import { ProfileLoadingIndicator } from "./profile-panel-states";
import { useProfileLoadingTheme } from "./use-profile-loading-theme";
import styles from "./profile-panel-states.module.css";

export function ProfileWorkspaceLoading({ cardFontClassName = "", overlay = false }: { cardFontClassName?: string; overlay?: boolean }) {
  const theme = useProfileLoadingTheme();
  const Root = overlay ? "div" : "main";
  // Loading belongs to the viewport, not the dashboard's hydrated/scaled canvas.
  return <Root id={overlay ? undefined : "main"} data-nav-tone="canvas" data-profile-theme={theme.mode} className={`${styles.loadingWorkspace} ${cardFontClassName}`} style={{ "--profile-theme-start": theme.start, "--profile-theme-end": theme.end, "--profile-text-color": theme.text, "--profile-accent": theme.mode === "dark" ? "#d9c562" : "#869653" } as CSSProperties}>
    <ProfileLoadingIndicator />
  </Root>;
}
