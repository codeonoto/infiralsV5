"use client";

import Link from "next/link";
import { SlidersHorizontalIcon, XIcon } from "@phosphor-icons/react";

type Props = {
  onAccept: () => void;
  onEssential: () => void;
  onPreferences: () => void;
  onDismiss: () => void;
  error: string;
};

export function CookieNotice({ onAccept, onEssential, onPreferences, onDismiss, error }: Props) {
  return <aside className="cookie-notice" aria-label="Cookie choices">
    <div className="cookie-notice-heading"><strong>Your cookie choices.</strong><button className="cookie-close" aria-label="Dismiss cookie notice" onClick={onDismiss}><XIcon size={20} aria-hidden="true" /></button></div>
    <p>These controls let this browser remember your notification signup. Advertising choices are managed separately through Google in Cookie settings. We do not use analytics cookies.</p>
    <div className="cookie-actions"><button className="privacy-primary" onClick={onAccept}>Accept</button><button className="privacy-secondary" onClick={onEssential}>Essential only</button><button className="privacy-text" aria-label="Cookie preferences" title="Preferences" onClick={onPreferences}><SlidersHorizontalIcon size={22} weight="bold" aria-hidden="true" /></button></div>
    <Link href="/privacy">PRIVACY &amp; COOKIES</Link>
    {error && <p className="privacy-error" role="status">{error}</p>}
  </aside>;
}
