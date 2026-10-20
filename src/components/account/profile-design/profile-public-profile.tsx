"use client";
import { profileDateDisplay } from "./profile-date-display";
import { useLegacyBlockAvatar } from "./profile-legacy-block-avatar";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Popover } from "radix-ui";
import overlay from "./profile-overlay.module.css";
import { ProfileTooltip } from "./profile-tooltip";
import { profileToast } from "./profile-toast";
import { blockAvatarURL, defaultProfileAvatar } from "@/lib/profile-avatar.mjs";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import Link from "next/link";
import { Check, Eye, PencilSimple, ShareNetwork, Trash } from "@phosphor-icons/react";
import { ProfileAvatarEditor } from "./profile-avatar-editor";
import { ProfileBlockAvatarPicker } from "./profile-block-avatar-picker";
import { ProfileFieldHelp } from "./profile-field-help";
import { ProfileRegionPicker } from "./profile-region-picker";
import { ProfileBirthdate } from "./profile-birthdate";
import { ProfileSelect, stringOptions } from "./profile-form-controls";
import { validBio, type ProfileIdentity } from "./profile-identity-model";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileTopGames } from "./profile-top-games";
import type { LibraryRecord } from "./profile-games-model";
import { ProfileCustomization } from "./profile-customization";
import { ProfileMusicEditor } from "./profile-music-editor";
import { ProfileConnectionSettings } from "./profile-connection-settings";
import type { ProfileCharacter, ProfileConnectionMap, ProfileTheme } from "./profile-editor-model";
import { identityError } from "./profile-save-model";
import styles from "./profile-public-profile.module.css";
import { useProfileRuntime } from "./profile-runtime";
import { ProfileActionButton } from "./profile-action-button";
type Props = {
  posterEditor?: ReactNode;
  savedSpotify: string; musicBusy?: boolean; onMusicSave: () => void; onMusicCancel: () => void; onMusicRemove: () => void;
  characterDirty?: boolean; onCharacterSave?: () => void; onCharacterCancel?: () => void;
  dobChangesUsed?: number;
  dobCorrectionsAvailable?: boolean;
  editorTab?: string; records: LibraryRecord[]; selectedIds: string[]; onFavoritesSave: (ids: string[]) => void;
  username: string; identity: ProfileIdentity; onProfileSave: (identity: ProfileIdentity) => void;
  theme: ProfileTheme; onThemeChange: (theme: ProfileTheme) => void; character: ProfileCharacter; onCharacterChange: (character: ProfileCharacter) => void;
  socialConnections: ProfileConnectionMap; gameConnections: ProfileConnectionMap; onSocialChange: (connections: ProfileConnectionMap) => void; onGameChange: (connections: ProfileConnectionMap) => void;
  spotify: string; onSpotifyChange: (url: string) => void; dirty: boolean; savedDob: string; onSave: () => void; onCancel: () => void; onVisitor?: () => void; visitorHref?: string; exists: boolean; reviewState: string;
};
export function ProfilePublicProfile(props: Props) {
  const runtime = useProfileRuntime();
  const [message, setMessage] = useState("");
  const [bioLimitOpen, setBioLimitOpen] = useState(false);
  const [locationValid, setLocationValid] = useState(true);
  const [tooltipFont, setTooltipFont] = useState("");
  const draft = props.identity;
  const legacyBlock = useLegacyBlockAvatar(draft.avatar);
  const dobChangesUsed = props.dobChangesUsed ?? 0;
  const dobCorrectionsAvailable = !runtime || props.dobCorrectionsAvailable !== false;
  const status = props.dirty && (message.startsWith("Profile changes applied") || message === "Changes discarded.") ? "" : message;
  function change<K extends keyof ProfileIdentity>(key: K, value: ProfileIdentity[K]) { props.onProfileSave({ ...draft, [key]: value }); setMessage(""); }
  function save() {
    if (props.reviewState === "Save error") { setMessage("Could not save your profile. Your draft and saved visitor version are preserved. Switch review state to Populated to retry."); profileToast.error("Could not save your profile. Your changes are preserved."); return; }
    if (props.reviewState === "Revision conflict") { setMessage("A newer saved version exists. Keep editing or Cancel to reload the saved profile. No draft was overwritten."); profileToast.error("A newer version exists. Review your changes before saving."); return; }
    if (props.reviewState === "Expired session") { setMessage("Your session expired. Sign in again before saving. Your draft is preserved in this design session."); profileToast.error("Your session expired. Your changes are preserved."); return; }
    const error = (!locationValid ? "Select a city, state or country from the location suggestions, or clear the field." : "") || identityError(draft);
    if (error) { setMessage(""); profileToast.error(error, [{ label: "Review fields", onClick: () => { window.setTimeout(() => document.getElementById("public-profile-name")?.focus(), 350); } }]); return; }
    props.onSave(); if (!runtime) { setMessage("Profile changes applied."); profileToast.success("Profile changes applied to this design session."); }
  }
  const profilePanel = <ProfileGlassCard className={styles.profileCard} aria-labelledby="public-identity-title"><h2 id="public-identity-title">Profile</h2>
    <div className={styles.identity}><div aria-hidden="true"><MemberAvatar username={props.username} avatar={draft.avatar} fallback={blockAvatarURL(draft.blockAvatar) || runtime?.defaultAvatarURL} size={56} /></div><span><strong>@{props.username}</strong><div className={styles.photoActions}><ProfileAvatarEditor hasPhoto={Boolean(draft.avatar) && !legacyBlock} onChange={value => { props.onProfileSave({ ...draft, avatar: value, ...(legacyBlock ? { blockAvatar: legacyBlock } : {}) }); setMessage(""); }} /><ProfileBlockAvatarPicker username={props.username} current={blockAvatarURL(draft.blockAvatar) || draft.avatar} onChange={block => { props.onProfileSave({ ...draft, avatar: "", blockAvatar: block }); setMessage(""); }} />{draft.avatar && !legacyBlock && <ProfileActionButton aria-label="Remove profile photo" onClick={() => { const fallback = runtime?.defaultAvatarURL || defaultProfileAvatar(props.username); props.onProfileSave({ ...draft, avatar: "", blockAvatar: draft.blockAvatar || fallback.split("/").pop()!.replace(".png", "") }); setMessage(""); }}><Trash size={14} aria-hidden="true" />Remove photo</ProfileActionButton>}</div></span></div>
    <div className={styles.fields}>
      <label htmlFor="public-profile-name">Display name <strong className={styles.required} aria-hidden="true">*</strong></label><input id="public-profile-name" value={draft.displayName} required minLength={3} aria-required="true" onChange={event => { if (Array.from(event.target.value).length <= 60) change("displayName", event.target.value); }} />
      <div className={styles.nameFields}><div><label htmlFor="profile-first-name">First name</label><input id="profile-first-name" value={draft.firstName} maxLength={60} autoComplete="given-name" onChange={event => change("firstName", event.target.value)} /></div><div><label htmlFor="profile-last-name">Last name</label><input id="profile-last-name" value={draft.lastName} maxLength={60} autoComplete="family-name" onChange={event => change("lastName", event.target.value)} /></div></div>
      <label htmlFor="public-profile-bio">Bio</label><Popover.Root open={bioLimitOpen} onOpenChange={setBioLimitOpen}><Popover.Anchor asChild><textarea id="public-profile-bio" value={draft.bio} rows={2} aria-describedby={bioLimitOpen ? "bio-limit" : undefined} onChange={event => { const value = event.target.value; if (validBio(value) || (Array.from(value).length < Array.from(draft.bio).length && !validBio(draft.bio))) { change("bio", value); setBioLimitOpen(false); } else { setTooltipFont(getComputedStyle(event.currentTarget).getPropertyValue("--font-profile-card")); setBioLimitOpen(true); } }} onBlur={() => setBioLimitOpen(false)} /></Popover.Anchor><Popover.Portal><Popover.Content asChild side="bottom" align="start" sideOffset={8} collisionPadding={16} onOpenAutoFocus={event => event.preventDefault()} onCloseAutoFocus={event => event.preventDefault()}><ProfileGlassCard id="bio-limit" role="status" data-profile-theme={props.theme.mode} className={`${styles.dobTooltip} ${styles.bioLimitTooltip} ${overlay.surface}`} style={{ "--font-profile-card":tooltipFont } as CSSProperties}>Bio limit reached. Keep it within 50 words and 250 characters.</ProfileGlassCard></Popover.Content></Popover.Portal></Popover.Root>
      <div className={styles.fieldLabel}><label htmlFor="public-profile-dob">Date of birth <strong className={styles.required} aria-hidden="true">*</strong></label><ProfileFieldHelp label="Why date of birth is required" theme={props.theme}><p>Required and private. Planned staff applications and online or LAN events may use it to check their own age requirements. Those services are not connected yet. <a href="/privacy#member-profiles" target="_blank" rel="noopener noreferrer">Privacy details</a></p></ProfileFieldHelp></div>{props.savedDob && (dobChangesUsed >= 2 || !dobCorrectionsAvailable) ? <div className={styles.savedDobField}><input id="public-profile-dob" value={profileDateDisplay(props.savedDob)} readOnly /><ProfileTooltip trigger={<button type="button" className={styles.dobEdit} aria-label="Date of birth editing unavailable" onFocus={event => setTooltipFont(getComputedStyle(event.currentTarget).getPropertyValue("--font-profile-card"))} onPointerEnter={event => setTooltipFont(getComputedStyle(event.currentTarget).getPropertyValue("--font-profile-card"))}><PencilSimple size={17} aria-hidden="true" /></button>}><ProfileGlassCard className={styles.dobTooltip} style={{ "--font-profile-card":tooltipFont, "--profile-text-color":props.theme.text, "--profile-glass-background":`linear-gradient(125deg,${props.theme.start}ee,${props.theme.end}ee)` } as CSSProperties}>{dobCorrectionsAvailable ? "You have changed your date of birth twice. It is now locked and cannot be edited." : "Date of birth corrections are not available yet. Your saved date is preserved."}</ProfileGlassCard></ProfileTooltip></div> : <ProfileBirthdate value={draft.dob} hasSavedDate={Boolean(props.savedDob)} correctionsRemaining={Math.max(0, 2 - dobChangesUsed)} onChange={value => change("dob", value)} />}
      <label htmlFor="public-profile-pronouns">Pronouns</label><ProfileSelect id="public-profile-pronouns" label="Pronouns" value={draft.pronouns} onChange={value => change("pronouns", value)} options={[{ value: "none", label: "Prefer not to say" }, ...stringOptions(["he/him", "she/her", "they/them", "he/they", "she/they", "any pronouns"])]} />
      <label htmlFor="public-profile-location">Location</label><ProfileRegionPicker value={draft.location} onChange={value => change("location", value)} onValidityChange={setLocationValid} previewOnly={!runtime} />
    </div><div className={styles.identityActions}><button type="button" disabled={!props.dirty || Boolean(runtime?.busy)} onClick={() => { props.onCancel(); setMessage(""); profileToast.info("Profile details discarded."); }}>Cancel</button><button type="button" disabled={!props.dirty || Boolean(runtime?.busy)} onClick={save}><Check size={16} aria-hidden="true" />Save profile</button></div><p className={styles.identityStatus} role="status">{status}</p></ProfileGlassCard>;
  const musicPanel = <ProfileGlassCard className={styles.musicEditor} aria-label="Profile music"><h2>Profile music</h2><ProfileMusicEditor sourceHelp={<ProfileFieldHelp label="Help with music sources" theme={props.theme}><p>If JioSaavn isn’t working, try SoundCloud instead. Switch to SoundCloud, paste a song link, then save your changes.</p></ProfileFieldHelp>} value={props.spotify} savedValue={props.savedSpotify} busy={props.musicBusy} onChange={props.onSpotifyChange} onSave={props.onMusicSave} onCancel={props.onMusicCancel} onRemove={props.onMusicRemove} /></ProfileGlassCard>;
  const visitorAction = props.visitorHref ? <Link href={props.visitorHref} target="_blank" rel="noopener noreferrer"><Eye size={16} aria-hidden="true" />Visitor</Link> : <button type="button" onClick={props.onVisitor}><Eye size={16} aria-hidden="true" />Visitor</button>;
  return <div className={styles.editorShell} data-has-poster-editor={Boolean(props.posterEditor)}><ProfileCustomization characterDirty={props.characterDirty} onCharacterSave={props.onCharacterSave} onCharacterCancel={props.onCharacterCancel} key={props.editorTab} initialTab={props.editorTab} theme={props.theme} onThemeChange={props.onThemeChange} character={props.character} onCharacterChange={props.onCharacterChange} profilePanel={profilePanel} connectionsPanel={<ProfileConnectionSettings embedded socialConnections={props.socialConnections} gameConnections={props.gameConnections} onSocialChange={props.onSocialChange} onGameChange={props.onGameChange} />} favoritePanel={<ProfileTopGames records={props.records} selectedIds={props.selectedIds} onSave={props.onFavoritesSave} controlled />} musicPanel={musicPanel} headingAction={<>{props.posterEditor}<button type="button" onClick={async () => { try { const url = new URL(props.visitorHref || `/u/${encodeURIComponent(props.username)}`, window.location.origin); await navigator.clipboard.writeText(url.href); profileToast.success("Profile link copied."); } catch { profileToast.error("Could not copy the profile link. Please try again."); } }}><ShareNetwork size={16} aria-hidden="true" />Share profile</button>{visitorAction}</>} /></div>;
}






