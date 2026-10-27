"use client";

import { useContext, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { esportsColorModeCookie, esportsColorModeKey, normalizeEsportsColorModePreference, parseEsportsColorModeCookie, resolveEsportsColorMode, type EsportsColorModePreference } from "@/lib/esports/accent-color";
import { EsportsInitialThemeContext } from "./esports-initial-theme";

const changeEvent = "infirals:esports-color-mode";
function cookiePreference(): EsportsColorModePreference {
  try { return parseEsportsColorModeCookie(document.cookie.split("; ").find(part => part.startsWith(`${esportsColorModeCookie}=`))?.split("=")[1]).preference; }
  catch { return "system"; }
}
function readSnapshot(): EsportsColorModePreference {
  try { const saved = localStorage.getItem(esportsColorModeKey); return saved === null ? cookiePreference() : normalizeEsportsColorModePreference(saved); }
  catch { return cookiePreference(); }
}
const readSystem = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
function persistMode(preference: EsportsColorModePreference, systemDark: boolean) {
  const value = `${preference}.${resolveEsportsColorMode(preference,systemDark)}`;
  try {
    if (document.cookie.split("; ").some(part => part === `${esportsColorModeCookie}=${value}`)) return;
    document.cookie = `${esportsColorModeCookie}=${value}; Path=/esports; Max-Age=31536000; SameSite=Lax`;
  } catch { /* Optional preferences remain usable when cookies are unavailable. */ }
}
function subscribeSystem(callback: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === esportsColorModeKey || event.key === null) callback(); };
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(changeEvent, callback); window.removeEventListener("storage", storage); };
}
export function useEsportsColorMode() {
  const initial = useContext(EsportsInitialThemeContext);
  const saved = useSyncExternalStore(subscribe, readSnapshot, () => initial.preference);
  const systemDark = useSyncExternalStore(subscribeSystem, readSystem, () => initial.mode === "dark");
  const [fallback, setFallback] = useState<EsportsColorModePreference | null>(null);
  const colorModePreference = fallback ?? saved;
  useLayoutEffect(() => {
    // Do not replace the saved server mode with an initial hydration snapshot.
    if (colorModePreference === readSnapshot() && systemDark === readSystem()) persistMode(colorModePreference,systemDark);
  }, [colorModePreference,systemDark]);
  function setColorMode(value: EsportsColorModePreference) {
    const mode = normalizeEsportsColorModePreference(value);
    try { localStorage.setItem(esportsColorModeKey, mode); setFallback(null); }
    catch { setFallback(mode); }
    persistMode(mode,readSystem());
    window.dispatchEvent(new Event(changeEvent));
  }
  return { colorMode: resolveEsportsColorMode(colorModePreference, systemDark), colorModePreference, setColorMode };
}
