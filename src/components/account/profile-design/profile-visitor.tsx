"use client";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import { useState, type CSSProperties } from "react";
import { Popover } from "radix-ui";
import { ProfileTooltip } from "./profile-tooltip";
import { ArrowLeft, Check, DownloadSimple, GearSix, ShareNetwork, UserCircleMinus, UserPlus, X } from "@phosphor-icons/react";
import { SiteHeader } from "@/components/site-header";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileGlassOverview } from "./profile-glass-overview";
import { ProfileGameCollections } from "./profile-game-collections";
import { publicProfile } from "./profile-save-model";
import type { LibraryRecord } from "./profile-games-model";
import base from "./owner-dashboard.module.css";
import styles from "./profile-visitor.module.css";

type FriendState = "signed-out" | "none" | "outgoing" | "incoming" | "friends" | "self" | "blocked" | "invalid";
export function ProfileVisitor({ profile, username, records, fontClass, onBack }: { profile: ReturnType<typeof publicProfile>; username: string; records: LibraryRecord[]; fontClass: string; onBack: () => void }) {
  const view = profile;
  const [friend, setFriend] = useState<FriendState>("signed-out");
  const [message, setMessage] = useState("");
  const theme = { "--profile-theme-start":view.theme.start, "--profile-theme-end":view.theme.end, "--profile-text-color":view.theme.text } as CSSProperties;
  const unavailable = friend === "blocked" || friend === "invalid";
  return <div className={`${base.page} ${styles.page} ${fontClass}`} data-profile-theme={view.theme.mode} style={theme}>
    <SiteHeader profilePreview />
    <main id="main" className={styles.content}>
      {unavailable ? <section className={styles.unavailable}><UserCircleMinus size={56} weight="light" aria-hidden="true" /><h1>Profile unavailable</h1><p>This profile cannot be viewed right now.</p><span>Check the profile link or try again later.</span></section> : <>
        <header className={styles.identity}><MemberAvatar className={styles.initialsAvatar} username={username} avatar={view.avatar} alt={`${view.displayName} profile photo`} /><div className={styles.identityName}><h1>{view.displayName}</h1><p>@{username}{view.pronouns !== "none" && ` · ${view.pronouns}`}{view.location && ` · ${view.location}`}</p></div><div className={styles.actions}>
          {(friend === "signed-out" || friend === "none") && <button onClick={() => { if (friend === "signed-out") setMessage("Sign in, return to this profile, then confirm your friend request. Live authentication is not connected in this review."); else { setFriend("outgoing"); setMessage("Request sent in this design session."); } }}><UserPlus size={16} aria-hidden="true" />Add friend</button>}
          {friend === "outgoing" && <><span>Request sent</span><button onClick={() => setFriend("none")}><X size={16} aria-hidden="true" />Cancel request</button></>}
          {friend === "incoming" && <><button onClick={() => setFriend("friends")}><Check size={16} aria-hidden="true" />Accept</button><button onClick={() => setFriend("none")}><X size={16} aria-hidden="true" />Decline</button></>}
          <button onClick={async () => { const url = `${location.origin}/u/${username}`; try { await navigator.clipboard.writeText(url); setMessage("Planned profile URL copied. The public route is not live yet."); } catch { setMessage(`Planned profile URL: ${url}`); } }}><ShareNetwork size={16} aria-hidden="true" />Share profile</button>
          <ProfileTooltip side="bottom" trigger={<button type="button" aria-label="Download profile unavailable"><DownloadSimple size={16} aria-hidden="true" />Download</button>}><ProfileGlassCard className={`${fontClass} ${styles.downloadTooltip}`} style={theme}>Profile download is not available yet. This feature is coming in a future update.</ProfileGlassCard></ProfileTooltip>
        </div></header>{message && <p className={styles.status} role="status">{message}</p>}
        <div className={styles.overview}><ProfileGlassOverview quote={view.bio} displayName={view.displayName} completedWebsiteTasks={[]} records={records} character={view.character} socialConnections={view.socials} spotify={view.spotify} visitor active reduceEffects onAdd={() => {}} /><ProfileGameCollections displayName={view.displayName} socialConnections={view.socials} connections={view.gaming} selectedIds={view.favorites} records={records} visitor onConnectionsChange={() => {}} onEditGame={() => {}} onAdd={() => {}} /></div>
      </>}
    </main>
    <Popover.Root><Popover.Trigger className={styles.reviewTrigger} aria-label="Open visitor controls"><GearSix size={20} aria-hidden="true" /></Popover.Trigger><Popover.Portal><Popover.Content asChild side="top" align="start" sideOffset={10} collisionPadding={16}><ProfileGlassCard className={`${fontClass} ${styles.reviewPanel}`} style={theme}><div className={styles.reviewHeading}><h2>Visitor controls</h2><Popover.Close aria-label="Close visitor controls"><X size={16} aria-hidden="true" /></Popover.Close></div><label>Preview state<select value={friend} onChange={event => { setFriend(event.target.value as FriendState); setMessage(""); }}>{["signed-out","none","outgoing","incoming","friends","self","blocked","invalid"].map(state => <option key={state}>{state}</option>)}</select></label><button onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />Back to owner</button></ProfileGlassCard></Popover.Content></Popover.Portal></Popover.Root>
  </div>;
}

