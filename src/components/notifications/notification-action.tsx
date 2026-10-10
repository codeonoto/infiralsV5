"use client";

import { useState } from "react";
import Link from "next/link";
import { useBrowserPreferences } from "@/components/privacy/browser-preferences";

export function NotificationAction({ action, token }: { action: "confirm" | "unsubscribe"; token: string }) {
  const { preferences, setNotification } = useBrowserPreferences();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/notifications/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, remember: preferences.functional }), cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again");
      setNotification(result); setDone(true);
      setMessage(action === "confirm" ? `We’ll notify you at ${result.maskedEmail} when INFIRALS launches are ready.` : "You’re unsubscribed. We won’t send you launch announcements.");
      // Remove the bearer token from the address bar after using it successfully.
      window.history.replaceState(null, "", `/notifications/${action}`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again"); }
    finally { setBusy(false); }
  }

  return <>
    <p>{action === "confirm" ? "Confirm that you want INFIRALS launch announcements, including Store, xStudio and xSkills." : "Stop INFIRALS launch announcements for this email address. You can subscribe again whenever you like."}</p>
    {!done && token && <button className="privacy-primary" disabled={busy} onClick={() => void submit()}>{busy ? "Working…" : action === "confirm" ? "Confirm launch updates" : "Unsubscribe"}</button>}
    <p className="notify-action-message" role="status">{message || (!token ? "Open the link from your email to continue." : "")}</p>
    <Link href="/store">Return to INFIRALS</Link>
  </>;
}
