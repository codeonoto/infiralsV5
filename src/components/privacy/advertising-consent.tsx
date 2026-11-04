"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { openAdvertisingChoices, publicAdvertisingPath, watchAdvertisingChoices, type AdvertisingChoiceState } from "@/lib/privacy/advertising-consent";

// The standard AdSense tag deploys the published Google CMP. Auto ads is kept
// OFF in the account; manual ad units retain their separate serving gate.
export function GoogleAdvertisingConsent({ publisherId }: { publisherId: string }) {
  const path = usePathname();
  if (!publicAdvertisingPath(path)) return null;
  return <Script id="infirals-adsense" async strategy="afterInteractive" crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`} />;
}

export function AdvertisingPrivacySettings({ onOpen }: { onOpen?: () => void }) {
  const [state, setState] = useState<AdvertisingChoiceState>("loading");
  useEffect(() => {
    const stop = watchAdvertisingChoices(window, setState);
    const timeout = window.setTimeout(() => setState(current => current === "loading" ? "unavailable" : current), 10000);
    return () => { window.clearTimeout(timeout); stop(); };
  }, []);

  function open() {
    onOpen?.();
    // Let the notification dialog release its focus trap before Google opens.
    window.setTimeout(() => {
      if (!openAdvertisingChoices(window)) setState("unavailable");
    }, 0);
  }

  return <div className="privacy-advertising">
    <strong>Advertising choices</strong>
    <p>Google manages advertising consent separately from notification memory. Advertising is currently disabled while our site is under review.</p>
    {state === "ready" && <button type="button" className="privacy-secondary" onClick={open}>Manage advertising choices</button>}
    <p role="status">{state === "loading" ? "Loading Google privacy choices…" : state === "not-required" ? "Google's European consent message does not apply in your region." : state === "unavailable" ? "Google privacy choices could not load. Refresh this page to try again. A browser blocker or network restriction may prevent them from loading." : "You can review your options or withdraw consent at any time."}</p>
  </div>;
}
