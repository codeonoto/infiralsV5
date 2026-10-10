"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { CookieIcon, XIcon } from "@phosphor-icons/react";
import "./privacy.css";

const preferenceCookie = "infirals_preferences";
type Preferences = { functional: boolean; saved: boolean };
type Notification = { status: "none" | "pending" | "confirmed" | "unsubscribed"; maskedEmail?: string };
type BrowserContext = {
  preferences: Preferences;
  notification: Notification;
  setNotification: (value: Notification) => void;
  forget: () => Promise<void>;
  openSettings: () => void;
};
const context = createContext<BrowserContext | null>(null);
const emptyNotification: Notification = { status: "none" };
const subscribe = (callback: () => void) => { window.addEventListener("infirals:preferences", callback); return () => window.removeEventListener("infirals:preferences", callback); };
const snapshot = () => document.cookie.split(";").map(x => x.trim()).find(x => x.startsWith(`${preferenceCookie}=`))?.split("=")[1] || "";

export function BrowserPreferences({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore(subscribe, snapshot, () => "");
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  let functional = false;
  let saved = false;
  try { const value = JSON.parse(decodeURIComponent(stored)); saved = value.version === 1 && typeof value.functional === "boolean"; functional = saved && value.functional; } catch { /* Invalid or absent cookie is treated as no preference. */ }
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [notification, setNotification] = useState<Notification>(emptyNotification);
  const [storageError, setStorageError] = useState("");

  const forget = useCallback(async () => {
    const response = await fetch("/api/notifications/session", { method: "DELETE", cache: "no-store" });
    if (!response.ok) throw new Error("Please try again to clear the remembered email");
    setNotification(emptyNotification);
  }, []);

  useEffect(() => {
    if (!functional) return;
    const controller = new AbortController();
    const refresh = () => {
      fetch("/api/notifications/status", { cache: "no-store", signal: controller.signal })
        .then(response => response.ok ? response.json() : null)
        .then(value => { if (value && ["none", "pending", "confirmed", "unsubscribed"].includes(value.status)) setNotification(value); })
        .catch(() => { /* Keep in-memory status when offline. Never manufacture a subscription. */ });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, [functional]);

  async function save(remember: boolean) {
    if (!remember) {
      try { await forget(); } catch { setStorageError("Your remembered email could not be cleared. Please try again."); return; }
    }
    document.cookie = `${preferenceCookie}=${encodeURIComponent(JSON.stringify({ version: 1, functional: remember }))}; Path=/; Max-Age=${180 * 86400}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    window.dispatchEvent(new Event("infirals:preferences"));
    setStorageError("");
    setOpen(false);
    setDismissed(true);
  }

  function openSettings() { setDraft(functional); setStorageError(""); setOpen(true); }

  return <context.Provider value={{ preferences: { functional, saved }, notification, setNotification, forget, openSettings }}>
    {children}
    {mounted && !saved && !dismissed && !open && <aside className="cookie-notice" aria-label="Cookie choices">
      <div className="cookie-notice-heading"><CookieIcon size={24} aria-hidden="true" /><strong>A little memory for your next visit</strong><button className="cookie-close" aria-label="Dismiss cookie notice" onClick={() => setDismissed(true)}><XIcon size={20} aria-hidden="true" /></button></div>
      <p>Essential cookies keep your choices working. With your permission, we’ll also remember your masked notification email on this browser. No advertising or analytics cookies are installed.</p>
      <div className="cookie-actions"><button className="privacy-primary" onClick={() => void save(true)}>Accept</button><button className="privacy-secondary" onClick={() => void save(false)}>Essential only</button><button className="privacy-text" onClick={openSettings}>Preferences</button></div>
      <Link href="/privacy">Privacy & cookies</Link>
    </aside>}
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal><Dialog.Overlay className="privacy-overlay" /><Dialog.Content className="privacy-dialog">
        <Dialog.Close className="cookie-close privacy-dialog-close" aria-label="Close cookie preferences"><XIcon size={25} aria-hidden="true" /></Dialog.Close>
        <p className="privacy-eyebrow">YOUR BROWSER · YOUR CHOICE</p><Dialog.Title>Cookie preferences</Dialog.Title>
        <Dialog.Description>Choose what this browser remembers. You can change these settings at any time.</Dialog.Description>
        <div className="privacy-choice"><div><strong>Essential</strong><p>Saves this choice and supports security checks when you request email updates.</p></div><span className="privacy-always">Always on</span></div>
        <label className="privacy-choice"><div><strong>Remember my notification email</strong><p>Shows your masked email across Notify Me forms for 90 days. Your full email is kept on the server, not in this cookie.</p></div><input className="privacy-switch" type="checkbox" checked={draft} onChange={event => setDraft(event.target.checked)} /></label>
        <div className="privacy-choice"><div><strong>Analytics & advertising</strong><p>We do not currently install these cookies.</p></div><span className="privacy-always">Not used</span></div>
        <p className="privacy-error" role="status">{storageError}</p><div className="cookie-actions"><button className="privacy-primary" onClick={() => void save(draft)}>Save preferences</button><button className="privacy-secondary" onClick={() => void save(false)}>Essential only</button></div>
        <Link href="/privacy">Read our privacy & cookie details</Link>
      </Dialog.Content></Dialog.Portal>
    </Dialog.Root>
    <button className="cookie-settings-launcher" aria-label="Cookie settings" onClick={openSettings}><CookieIcon size={22} aria-hidden="true" /></button>
  </context.Provider>;
}

export function useBrowserPreferences() {
  const value = useContext(context);
  if (!value) throw new Error("BrowserPreferences must wrap notification forms");
  return value;
}

export function CookieSettingsButton() {
  const { openSettings } = useBrowserPreferences();
  return <button type="button" className="cookie-footer-button" onClick={openSettings}>Cookie settings</button>;
}
