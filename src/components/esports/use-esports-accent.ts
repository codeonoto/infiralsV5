"use client";

import { useContext, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { esportsAccentCookie, normalizeEsportsAccent, parseEsportsAccentCookie, type EsportsAccent } from "@/lib/esports/accent-color";
import { EsportsInitialThemeContext } from "./esports-initial-theme";

const preferenceKey = "infirals.esports.accent.v2";
const changeEvent = "infirals:esports-accent";
function cookieAccent(): EsportsAccent {
  try { return parseEsportsAccentCookie(document.cookie.split("; ").find(part => part.startsWith(`${esportsAccentCookie}=`))?.split("=")[1]); }
  catch { return parseEsportsAccentCookie(undefined); }
}
function persistAccent(accent: EsportsAccent) {
  const value = `${esportsAccentCookie}=${accent.slice(1)}`;
  try {
    if (document.cookie.split("; ").some(part => part === value)) return;
    document.cookie = `${value}; Path=/esports; Max-Age=31536000; SameSite=Lax`;
  } catch { /* Color selection remains usable when cookies are unavailable. */ }
}

function readSnapshot() {
  try {
    const saved = localStorage.getItem(preferenceKey);
    return JSON.stringify(saved ? normalizeEsportsAccent(JSON.parse(saved)) : cookieAccent());
  } catch { return JSON.stringify(cookieAccent()); }
}

function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === preferenceKey || event.key === null) callback(); };
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(changeEvent, callback); window.removeEventListener("storage", storage); };
}

export function useEsportsAccent() {
  const initial = useContext(EsportsInitialThemeContext);
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => JSON.stringify(initial.accent));
  const [fallback, setFallback] = useState<EsportsAccent | null>(null);
  const accent: EsportsAccent = fallback ?? JSON.parse(snapshot);
  useLayoutEffect(() => {
    if (accent === JSON.parse(readSnapshot())) persistAccent(accent);
  }, [accent]);
  function setAccent(value: EsportsAccent) {
    const normalized = normalizeEsportsAccent(value);
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(normalized));
      setFallback(null);
    } catch { setFallback(normalized); }
    persistAccent(normalized);
    window.dispatchEvent(new Event(changeEvent));
  }
  return { accent, setAccent };
}
