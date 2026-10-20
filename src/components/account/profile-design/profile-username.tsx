"use client";

import { useState, type FormEvent } from "react";
import { At, Check, Info, PencilSimple } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileTooltip } from "./profile-tooltip";
import { useProfileRuntime } from "./profile-runtime";
import { nextRenameDate, validUsername } from "./profile-identity-model";
import { profileToast } from "./profile-toast";
import styles from "./profile-settings.module.css";

export function ProfileUsername({ displayName, onUsernameChange }: { displayName: string; onUsernameChange: (value: string) => void }) {
  const runtime = useProfileRuntime();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(displayName);
  const [renamedAt, setRenamedAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const nextRename = runtime?.nextRenameAt ?? (renamedAt ? nextRenameDate(renamedAt) : "");
  const locked = Boolean(nextRename && new Date(nextRename) > new Date());
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving || locked || username === displayName || !validUsername(username)) return;
    setSaving(true); setError("");
    try {
      if (runtime) await runtime.rename(username);
      else { onUsernameChange(username); setRenamedAt(new Date().toISOString()); }
      setEditing(false);
      profileToast.success(runtime ? "Username saved." : "Preview username updated.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Username could not be saved."); }
    finally { setSaving(false); }
  }
  return <ProfileGlassCard className={`${styles.card} ${styles.usernameCard}`}>
    <div className={styles.usernameHeading}><h2>Username</h2><ProfileTooltip align="start" trigger={<button type="button" className={styles.usernameInfo} aria-label="Username rules"><Info size={17} aria-hidden="true" /></button>}><ProfileGlassCard className={styles.usernameTooltip}><p>Use 3–24 lowercase letters, numbers or underscores. Start with a letter or number.</p><p>You can change your username once every 90 days.</p>{locked && <p>Next change: {new Date(nextRename).toLocaleString("en-IN", { timeZone: "Asia/Calcutta", dateStyle: "medium", timeStyle: "short" })} IST.</p>}</ProfileGlassCard></ProfileTooltip></div>
    {editing ? <form onSubmit={save}><label className={styles.field} htmlFor="account-username"><span>New username</span><input autoFocus id="account-username" autoComplete="username" value={username} maxLength={24} disabled={saving} aria-invalid={Boolean(error) || !validUsername(username)} aria-describedby={error ? "username-error" : undefined} onChange={event => { setUsername(event.target.value.toLowerCase()); setError(""); }} /></label>{error && <p id="username-error" role="alert">{error}</p>}<div className={styles.actions}><button type="button" disabled={saving} onClick={() => { setEditing(false); setError(""); }}>Cancel</button><button type="submit" disabled={saving || runtime?.busy || locked || username === displayName || !validUsername(username)}><Check size={15} aria-hidden="true" />{saving ? "Saving…" : "Save username"}</button></div></form> : <div className={styles.usernameDisplay}><span className={styles.usernameEmblem} aria-hidden="true"><At size={28} weight="light" /></span><strong>@{displayName}</strong><button type="button" disabled={saving || runtime?.busy || locked} onClick={() => { setUsername(displayName); setError(""); setEditing(true); }}><PencilSimple size={15} aria-hidden="true" />Edit</button></div>}
  </ProfileGlassCard>;
}
