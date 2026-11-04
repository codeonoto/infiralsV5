"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { editorialThemePath, independentThemePath, normalizeSiteTheme, resolveSiteTheme, siteThemeEvent, siteThemeKey, type SiteThemePreference } from "@/lib/site-theme";

const ThemeContext = createContext({ preference: "light" as SiteThemePreference, mode: "light" as "light" | "dark", setPreference: (() => {}) as (value: SiteThemePreference) => void });
export const useSiteTheme = () => useContext(ThemeContext);
export function SiteThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [preference, setSaved] = useState<SiteThemePreference>("light");
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const sync = () => {
      try { setSaved(normalizeSiteTheme(localStorage.getItem(siteThemeKey))); } catch { /* Keep the current session preference. */ }
      setReady(true);
    };
    sync();
    const storage = (event: StorageEvent) => { if (event.key === siteThemeKey || event.key === null) sync(); };
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener("storage", storage); };
  }, []);
  const mode = resolveSiteTheme(preference, false);
  useLayoutEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const independent = independentThemePath(pathname);
    root.dataset.siteTheme = independent ? "light" : mode;
    root.dataset.themeScope = independent ? "independent" : "global";
    root.dataset.publicPalette = editorialThemePath(pathname) ? "editorial" : "default";
    window.dispatchEvent(new Event("infirals:surface"));
  }, [mode, pathname, ready]);
  const setPreference = (value: SiteThemePreference) => {
    value = normalizeSiteTheme(value);
    if (value === preference) return;
    setSaved(value);
    try { localStorage.setItem(siteThemeKey, value); } catch { /* Session mode works without storage. */ }
    window.dispatchEvent(new Event(siteThemeEvent));
  };
  return <ThemeContext.Provider value={{ preference, mode, setPreference }}>{children}</ThemeContext.Provider>;
}
export function SiteThemeControl({ decorative = false, variant = "segmented" }: { decorative?: boolean; variant?: "segmented" | "toggle" }) {
  const { preference, setPreference } = useSiteTheme();
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(preference);
  useEffect(() => {
    if (previous.current === preference || decorative) return;
    previous.current = preference;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.fromTo(variant === "toggle" ? 'button svg' : '[aria-pressed="true"] svg', { rotation: -70, scale: .55, opacity: .25 }, { rotation: 0, scale: 1, opacity: 1, duration: .4, ease: "back.out(1.5)", clearProps: "transform,opacity" });
    }, root);
    return () => context.revert();
  }, [preference, decorative, variant]);
  if (variant === "toggle") {
    const dark = preference === "dark";
    const Icon = dark ? MoonIcon : SunIcon;
    return <div ref={root} className="site-theme-control site-theme-toggle" role="group" aria-label="Website theme"><button type="button" aria-label={`Use ${dark ? "light" : "dark"} theme`} aria-pressed={dark} title={`Switch to ${dark ? "light" : "dark"} mode`} onClick={() => setPreference(dark ? "light" : "dark")}><Icon size={21} aria-hidden="true" /></button></div>;
  }
  return <div ref={root} className="site-theme-control" role={decorative ? undefined : "group"} aria-label={decorative ? undefined : "Website theme"}>{([
    ["light", "Light", SunIcon], ["dark", "Dark", MoonIcon],
  ] as const).map(([value, label, Icon]) => decorative ? <span key={value} data-active={preference === value}><Icon size={16} aria-hidden="true" /></span> : <button key={value} type="button" aria-label={`Use ${label.toLowerCase()} theme`} title={label} aria-pressed={preference === value} onClick={() => setPreference(value)}><Icon size={16} aria-hidden="true" /></button>)}</div>;
}
