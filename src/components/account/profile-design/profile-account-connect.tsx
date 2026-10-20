"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowSquareOut, Check, ShieldCheck } from "@phosphor-icons/react";
import { errorMessage, profileFetch } from "@/lib/member-profile/client";
import { useProfileRuntime } from "./profile-runtime";
import { profileToast } from "./profile-toast";
import styles from "./profile-owner-panels.module.css";

type Flow = { status: string; identity?: { label: string; url: string }; errorCode?: string };
export function ProfileAccountConnect({ provider, name, logo, onSaved, initialFlowId = "", authorizationFailed = false }: { provider: string; name: string; logo: ReactNode; onSaved: () => void; initialFlowId?: string; authorizationFailed?: boolean }) {
  const runtime = useProfileRuntime();
  const authorizationWindow = useRef<Window | null>(null);
  const ownerKey = runtime?.ownerKey;
  const [availability, setAvailability] = useState<{ available: boolean; reason: string } | null>(null);
  const [flowId, setFlowId] = useState(initialFlowId);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState(authorizationFailed ? "Account authorization was not completed. Try connecting again." : "");
  useEffect(() => {
    let active = true;
    if (ownerKey) void profileFetch<{ available: boolean; reason: string }>(`/connections/${provider}/availability`, "GET", undefined, ownerKey).then(value => { if (active) setAvailability(value); }).catch(error => { if (active) setFailure(error.message); });
    return () => { active = false; };
  }, [ownerKey, provider]);
  useEffect(() => {
    if (!flowId || !ownerKey) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const deadline = Date.now() + 10 * 60 * 1000;
    async function poll() {
      try {
        if (Date.now() > deadline) throw new Error(errorMessage("AUTHORIZATION_EXPIRED"));
        const next = await profileFetch<Flow>(`/connections/${provider}/status?flowId=${flowId}`, "GET", undefined, ownerKey);
        if (!active) return;
        setFlow(next);
        if (next.status === "failed") { setFailure(errorMessage(next.errorCode ?? "PROVIDER_UNAVAILABLE")); return; }
        if (next.status === "authorized" || next.status === "saved") { authorizationWindow.current?.close(); authorizationWindow.current = null; window.focus(); return; }
        timer = setTimeout(() => { void poll(); }, 2000);
      } catch (error) { if (active) setFailure(error instanceof Error ? error.message : "Connection unavailable."); }
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [flowId, ownerKey, provider]);
  async function connect() {
    if (!runtime || working) return;
    // Open during the user's click so browsers do not block the authorization tab.
    const authorization = window.open("about:blank", "_blank");
    if (!authorization) { profileToast.error("Allow a new tab for INFIRALS, then connect again."); return; }
    authorization.opener = null;
    authorizationWindow.current?.close();
    authorizationWindow.current = authorization;
    setWorking(true); setFailure(""); setFlow(null); setFlowId("");
    try {
      const next = await profileFetch<{ url: string; flowId: string }>(`/connections/${provider}/start`, "POST", {}, runtime.ownerKey);
      authorization.location.replace(next.url); setFlowId(next.flowId);
    } catch (error) { authorization.close(); const message = error instanceof Error ? error.message : "Connection unavailable."; setFailure(message); profileToast.error(message); }
    finally { setWorking(false); }
  }
  async function save() {
    if (!runtime || !flow?.identity || working) return;
    setWorking(true);
    try { await runtime.saveConnection(provider, flowId); profileToast.success(`${name} account connected.`); onSaved(); }
    catch (error) { profileToast.error(error instanceof Error ? error.message : "Connection could not be saved."); }
    finally { setWorking(false); }
  }
  const pending = Boolean(flowId && !failure && (!flow || ["pending", "exchanging"].includes(flow.status)));
  return <div className={styles.accountConnect}>
    <div className={styles.accountConnectCard}><span className={styles.accountConnectLogo}>{logo}</span><div><strong>{flow?.identity?.label ?? `Connect your ${name} account`}</strong><p>{flow?.identity ? "Account authorized. Save to show this connection on your public profile." : "Sign in with the provider in a new tab to confirm this account belongs to you."}</p></div>{flow?.identity && <ShieldCheck size={22} aria-label="Account authorized" />}</div>
    {flow?.identity ? <><a href={flow.identity.url} target="_blank" rel="noopener noreferrer" className={styles.accountProfileLink}>View authorized profile <ArrowSquareOut size={16} aria-hidden="true" /></a><button className={styles.save} type="button" disabled={working || runtime?.busy} onClick={() => void save()}>{working ? "Saving…" : "Save connection"}<Check size={16} aria-hidden="true" /></button><button type="button" className={styles.accountRetry} disabled={working || runtime?.busy} onClick={() => void connect()}>Choose another account</button></> : <><button className={styles.save} type="button" disabled={!runtime || !availability?.available || working || runtime.busy} onClick={() => void connect()}>{working ? "Opening…" : pending ? `Try ${name} again` : `Connect ${name}`}<ArrowSquareOut size={17} aria-hidden="true" /></button><p role="status">{failure || (pending ? "Waiting for authorization. Return here after completing the provider’s sign-in." : !runtime ? "Open your account profile to connect a real account." : !availability ? "Checking account linking…" : availability.reason)}</p></>}
  </div>;
}
