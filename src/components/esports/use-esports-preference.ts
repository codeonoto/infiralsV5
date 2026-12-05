"use client";

import { useSyncExternalStore } from "react";

const eventName = "infirals:esports-preference";
const temporary = new Map<string,string>();
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(eventName, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(eventName, notify);
  };
}

export function useEsportsPreference(key: string) {
  const storageKey = `infirals.esports.${key}`;
  const value = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(storageKey) ?? ""; } catch { return temporary.get(storageKey) ?? ""; }
  }, () => "");
  function set(next: string) {
    try {
      if (next) localStorage.setItem(storageKey,next);
      else localStorage.removeItem(storageKey);
    } catch { temporary.set(storageKey,next); }
    window.dispatchEvent(new Event(eventName));
  }
  return [value, set] as const;
}
