"use client";

import { useEffect, useSyncExternalStore } from "react";
import { defaultProfileTheme, type ProfileTheme } from "./profile-editor-model";

const key = "infirals-profile-loading-theme";
const subscribe = () => () => {};

export function useProfileLoadingTheme() {
  const raw = useSyncExternalStore(subscribe, () => { try { return sessionStorage.getItem(key) || ""; } catch { return ""; } }, () => "");
  try {
    const theme = JSON.parse(raw) as ProfileTheme;
    if ([theme.start, theme.end, theme.text].every(color => /^#[0-9a-f]{6}$/i.test(color)) && ["light", "dark"].includes(theme.mode)) return theme;
  } catch {}
  return defaultProfileTheme;
}

export function useRememberProfileLoadingTheme(theme?: ProfileTheme) {
  useEffect(() => { if (theme) { try { sessionStorage.setItem(key, JSON.stringify(theme)); } catch {} } }, [theme]);
}
