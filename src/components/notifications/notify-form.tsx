"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Script from "next/script";
import Link from "next/link";
import { useBrowserPreferences } from "@/components/privacy/browser-preferences";
import { setRadialFillOrigin } from "@/components/radial-fill";

type Turnstile = { render: (element: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void; reset: (id: string) => void };
declare global { interface Window { turnstile?: Turnstile } }

export function NotifyForm({ name }: { name: string }) {
  const { notification, setNotification, preferences, forget } = useBrowserPreferences();
  const id = useId();
  const [config, setConfig] = useState<{ enabled: boolean; siteKey?: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [securityToken, setSecurityToken] = useState("");
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const saved = !editing && Boolean(notification.maskedEmail) && ["pending", "confirmed"].includes(notification.status);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/notifications/config", { signal: controller.signal, cache: "no-store" }).then(r => r.ok ? r.json() : null).then(value => { if (value) setConfig(value); }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!ready || !config?.enabled || !config.siteKey || !container.current || !window.turnstile || saved) return;
    widget.current = window.turnstile.render(container.current, { sitekey: config.siteKey, action: "notify", theme: "light", size: "flexible", callback: (value: string) => setSecurityToken(value), "expired-callback": () => setSecurityToken(""), "error-callback": () => { setSecurityToken(""); setMessage("Security check could not load. Please try again."); } });
    return () => { if (widget.current) window.turnstile?.remove(widget.current); widget.current = null; };
  }, [ready, config, saved]);

  async function notify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email"), adult: data.get("adult") === "on", consent: data.get("consent") === "on", website: data.get("website"), turnstileToken: securityToken, remember: preferences.functional }), cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again");
      setNotification(result); setEditing(false);
    } catch (error) { setMessage(error instanceof Error ? error.message : "We could not save your request. Please try again."); }
    finally { setBusy(false); setSecurityToken(""); if (widget.current) window.turnstile?.reset(widget.current); }
  }

  async function changeEmail() {
    try { await forget(); setEditing(true); setMessage(""); } catch { setMessage("We could not clear the remembered email. Please try again."); }
  }

  if (saved) return <div className="notify-saved" role="status">
    <strong>{notification.status === "confirmed" ? "You’re on the list" : "One last step"}</strong>
    <p>{notification.status === "confirmed" ? "We’ll notify you at" : "Confirm the email we sent to"}<br /><b>{notification.maskedEmail}</b></p>
    <p>{notification.status === "confirmed" ? "You’re signed up for INFIRALS launches, including Store, xStudio and xSkills." : "Check your inbox and spam folder. Click the confirmation link to join launch updates."}</p>
    <button onClick={() => { setEditing(true); setMessage(""); }}>Resend / use another email</button><button onClick={() => void changeEmail()}>Forget on this browser</button>
    {message && <p role="alert">{message}</p>}
  </div>;

  return <>
    <form onSubmit={notify} aria-label={`${name} launch notifications`}>
      <div className="store-email"><label className="sr-only" htmlFor={`${id}-email`}>Your email address</label><input id={`${id}-email`} name="email" type="email" autoComplete="email" placeholder="Enter your email address" required maxLength={254} aria-describedby={`${id}-status`} disabled={busy} /><button type="submit" disabled={busy || !config?.enabled || !securityToken} onPointerEnter={setRadialFillOrigin}><span>{busy ? "Sending…" : "Notify Me"}</span></button></div>
      <label className="notify-consent"><input name="adult" type="checkbox" required disabled={busy} /><span>I am 18 or older.</span></label>
      <label className="notify-consent"><input name="consent" type="checkbox" required disabled={busy} /><span>Email me about INFIRALS launches, including Store, xStudio and xSkills. <Link href="/privacy">Privacy details</Link></span></label>
      <div className="notify-honeypot" aria-hidden="true"><label htmlFor={`${id}-website`}>Leave this empty</label><input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" /></div>
      {config?.enabled && <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setMessage("The security check could not load. Please try again.")} /><div className="notify-security" ref={container} /></>}
    </form>
    <p id={`${id}-status`} className="store-form-note" role="status">{message || (config?.enabled ? "Confirm your email to receive launch updates. You can unsubscribe at any time." : config === null ? "Checking notification availability…" : "Notifications are temporarily unavailable. Please try again later.")}</p>
  </>;
}
