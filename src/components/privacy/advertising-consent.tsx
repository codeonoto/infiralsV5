"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { openAdvertisingChoices, publicAdvertisingPath, watchAdvertisingChoices, type AdvertisingChoiceState } from "@/lib/privacy/advertising-consent";

// Google's account-generated messaging tag loads the published CMP independently
// of ad placements. No ad-blocking recovery message is published in the account.
export function GoogleAdvertisingConsent({ publisherId, servingEnabled }: { publisherId: string; servingEnabled: boolean }) {
  const path = usePathname();
  if (!publicAdvertisingPath(path)) return null;
  return <>
    <iframe name="googlefcPresent" title="Google consent service" hidden style={{ display: "none", width: 0, height: 0, border: 0 }} />
    <Script id="infirals-google-consent" async strategy="afterInteractive" src={`https://fundingchoicesmessages.google.com/i/${publisherId.replace("ca-", "")}?ers=1`} />
    {servingEnabled && <Script id="infirals-adsense" async strategy="afterInteractive" crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`} />}
  </>;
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
    <p role="status">{state === "loading" ? "Loading Google privacy choices…" : state === "not-required" ? "Google's European consent message does not apply in your region." : state === "unavailable" ? "Google advertising choices are not available for this visit. The message is region-dependent and may also be affected by browser or network restrictions." : "You can review your options or withdraw consent at any time."}</p>
  </div>;
}
