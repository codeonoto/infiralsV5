"use client";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

export function Turnstile({ onToken, attempt, siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY }: {
  onToken: (token: string) => void; attempt: number; siteKey?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [compact, setCompact] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const loaded = useCallback(() => setReady(true), []);
  useEffect(() => {
    const page = document.documentElement;
    const sync = () => setTheme(page.dataset.siteTheme === "dark" ? "dark" : "light");
    const observer = new MutationObserver(sync);
    observer.observe(page, { attributes: true, attributeFilter: ["data-site-theme"] });
    sync();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!root.current) return;
    const observer = new ResizeObserver(entries => setCompact(entries[0].contentRect.width < 300));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!ready || !theme || !root.current || !window.turnstile) return;
    const api = window.turnstile;
    onToken("");
    const widget = api.render(root.current, {
      sitekey: siteKey,
      theme, size: compact ? "compact" : "flexible",
      callback: (token: string) => { setFailed(false); onToken(token); },
      "expired-callback": () => onToken(""),
      "error-callback": () => { onToken(""); setFailed(true); },
    });
    return () => { api.remove(widget); };
  }, [ready, onToken, attempt, compact, theme, siteKey]);
  return <div className="accounts-captcha"><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={loaded} onError={() => setFailed(true)} strategy="afterInteractive" /><div ref={root} />{failed && <p role="alert">Security check couldn’t load. Reload this page or check your connection.</p>}</div>;
}
