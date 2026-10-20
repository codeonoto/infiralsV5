"use client";
import type {UploadProgress} from "@/lib/member-profile/client";

import {publishProfileUpdated} from "@/components/accounts/profile-updated";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Dialog } from "radix-ui";
import { X, LockSimple } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import pageDesign from "@/components/ui/page-design.module.css";
import { ProfileClientError, profileFetch, errorMessage } from "@/lib/member-profile/client";
import type { NotificationAction } from "@/components/ui/site-toaster";
import { ProfileSidebar } from "./profile-sidebar";
import { ProfileMobileNavigation } from "./profile-mobile-navigation";
import { ProfileSocialRail } from "./profile-social-rail";
import { ProfilePublicProfile } from "./profile-public-profile";
import { ProfileGlassOverview } from "./profile-glass-overview";
import { ProfileGameCollections } from "./profile-game-collections";
const ProfilePosterEditor = dynamic(() => import("./profile-poster-editor"));
const ProfileMyGames = dynamic(() => import("./profile-my-games").then(module => module.ProfileMyGames));
import { ProfileSettings } from "./profile-settings";
import { ProfileSocials, type SocialDirectory } from "./profile-socials";
import { isProfileSettingsId } from "./profile-settings-model";
import { ProfileRuntimeContext, type Crop, type FriendAction, type NotificationPreferences } from "./profile-runtime";
import { fromBackend, toBackend, libraryFromBackend, libraryToBackend, type Owner, type Contacts, type BackendRecord } from "./profile-backend-model";
import { automaticFields, automaticProfileKey, profileSaveCandidate, sameCharacter } from "./profile-save-scopes";
import {snapshotKey,libraryDraftKey} from "./profile-dirty-state";
import {ProfileLoadingIndicator} from "./profile-panel-states";
import { acknowledgeSnapshot } from "./profile-save-acknowledgement";
import { mergeProfileDraft, type DraftChoices } from "./profile-draft-merge";
import { identityError, musicReference, type ProfileDraft } from "./profile-save-model";
import type { LibraryRecord } from "./profile-games-model";
import { ProfileWorkspace, ProfilePanelStack } from "./profile-workspace";
import { ProfileWorkspaceLoading } from "./profile-workspace-loading";
import { useProfileLoadingBoundary } from "./profile-loading-boundary";
import { profileSection } from "./profile-location";
import { useRememberProfileLoadingTheme } from "./use-profile-loading-theme";
import { profileToast } from "./profile-toast";
import { ProfileProgress } from "./profile-progress";
import styles from "./owner-dashboard.module.css";
import live from "./profile-persistent.module.css";

type Pending = { label: string; run: () => Promise<unknown>; apply: (value: never) => void | Promise<void>; profileBase?: Owner };

function directoryFrom(contacts: Contacts): SocialDirectory {
  const name = (id: string) => contacts.friends.find(friend => friend.targetId === id)?.username ?? contacts.blocks.find(block => block.targetId === id)?.username ?? id;
  return { avatars: Object.fromEntries([...contacts.friends, ...contacts.blocks].filter(member => member.avatarURL).map(member => [name(member.targetId), member.avatarURL!])), friends: contacts.friends.filter(friend => friend.status === "accepted").map(friend => friend.username), requests: contacts.friends.filter(friend => friend.status === "pending").map(friend => ({ username: friend.username, direction: friend.direction })), blocked: contacts.blocks.map(block => name(block.targetId)), groups: contacts.groups.map(group => ({ id: group.id, name: group.name, members: group.friendIds.map(name) })) };
}
export function PersistentOwnerDashboard({ cardFontClassName = "", initialError = "", initialOwner }: { cardFontClassName?: string; initialError?: string; initialOwner?: Owner }) {
  const initialOwnerRef = useRef(initialOwner);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [records, setRecords] = useState<LibraryRecord[]>([]);
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [catalog, setCatalog] = useState({ gameIds: [] as string[], galleryIds: [] as string[], uploadsAvailable: false, mediaAvailable: false });
  const [directory, setDirectory] = useState<SocialDirectory>({ friends: [], requests: [], groups: [], blocked: [] });
  const [birthday, setBirthday] = useState(true);
  const [notifications, setNotifications] = useState<NotificationPreferences>({ community: true, games: true });
  const searchParams = useSearchParams();
  const active = profileSection(searchParams.get("section"));
  const [editorTab, setEditorTab] = useState(searchParams.get("panel") === "connections" ? "connections" : "profile");
  const [loading, setLoading] = useState(!initialError);
  const setProfileLoading = useProfileLoadingBoundary();
  const waitingForProfile = loading && (!owner || !draft || !contacts);
  useEffect(() => { setProfileLoading?.(waitingForProfile); }, [setProfileLoading, waitingForProfile]);
  const [error, setError] = useState(initialError);
  const [errorCode, setErrorCode] = useState("SERVICE_UNAVAILABLE");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [latest, setLatest] = useState<Owner | null>(null);
  const [conflictBase, setConflictBase] = useState<Owner | null>(null);
  const [conflictChoices, setConflictChoices] = useState<DraftChoices>({});
  const pending = useRef<Pending | null>(null);
  const running = useRef(false);
  const [backgroundSave, setBackgroundSave] = useState(false);
  const [operationLabel, setOperationLabel] = useState("");
  const failedLibraryKey = useRef<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useRememberProfileLoadingTheme(draft?.theme);
  const staged = useRef(new Set<string>());
  const failedAutomaticKey = useRef<string | null>(null);
  const identityDirty = Boolean(owner && draft && snapshotKey(draft.identity) !== snapshotKey(fromBackend(owner).identity));
  const characterDirty = Boolean(owner && draft && !sameCharacter(draft.character, fromBackend(owner).character));
  const musicDirty = Boolean(owner && draft && draft.spotify !== fromBackend(owner).spotify);
  const automaticKey = draft ? automaticProfileKey(draft) : "";
  const automaticDirty = Boolean(owner && draft && automaticKey !== automaticProfileKey(fromBackend(owner)));
  const libraryDirty = Boolean(owner && libraryDraftKey(records) !== libraryDraftKey(libraryFromBackend(owner.library)));
  const groupsDirty = Boolean(contacts && JSON.stringify(directory.groups) !== JSON.stringify(directoryFrom(contacts).groups));
  const posterDirty = Boolean(owner && draft && snapshotKey(draft.posterLayout ?? null) !== snapshotKey(owner.profile.posterLayout ?? null));
  const dirty = posterDirty || identityDirty || characterDirty || musicDirty || automaticDirty || libraryDirty || groupsDirty || birthday !== owner?.preferences.birthdayWishes || snapshotKey(notifications) !== snapshotKey(owner?.preferences.notifications) || uncertain;
  const locked = busy || uncertain || Boolean(latest);
  const hasOwner = Boolean(owner);
  const needsPrivateMedia = Boolean(owner?.profile.avatarAssetId || owner?.profile.character.kind === "custom");
  useEffect(() => {
    if (!hasOwner) return;
    if (!catalog.uploadsAvailable) profileToast.warning("Image uploads are unavailable until processing and moderation are configured.");
    else if (!catalog.mediaAvailable && needsPrivateMedia) profileToast.warning("Private image delivery is unavailable. Saved attachments are preserved.");
  }, [hasOwner, catalog.uploadsAvailable, catalog.mediaAvailable, needsPrivateMedia]);
  const load = useCallback(async function loadSavedProfile() {
    setLoading(true); setError("");
    try {
      const cached = initialOwnerRef.current;
      initialOwnerRef.current = undefined;
      const next = cached ?? await profileFetch<Owner>();
      const [people, metadata] = await Promise.all([profileFetch<Contacts>("/groups", "GET", undefined, next.ownerKey), profileFetch<typeof catalog>("/catalog", "GET", undefined, next.ownerKey)]);
      setCatalog(metadata);
      setNotifications(next.preferences.notifications);
      setOwner(next); setDraft(fromBackend(next)); setRecords(libraryFromBackend(next.library)); setBirthday(next.preferences.birthdayWishes); setContacts(people); setDirectory(directoryFrom(people));
      setMessage("Profile loaded.");
    } catch (error) { const message = error instanceof Error ? error.message : "The profile service is unavailable."; setError(message); profileToast.error(message, [{ label: "Retry loading", onClick: () => { void loadSavedProfile(); } }]); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const controller = new AbortController(); if (!initialError) { void Promise.resolve().then(() => { if (!controller.signal.aborted) void load(); }); } return () => controller.abort(); }, [load, initialError]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    const leave = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest("a");
      if (anchor && (!anchor.target || anchor.target === "_self") && anchor.href !== location.href && !window.confirm("You have unsaved changes or an unresolved request. Discard and leave?")) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    const pop = (event: PopStateEvent) => { if (!window.confirm("You have unsaved changes or an unresolved request. Discard and leave?")) { event.stopImmediatePropagation(); history.forward(); } };
    // Run before the shared document-level transition listener schedules router.push.
    window.addEventListener("beforeunload", unload); window.addEventListener("popstate", pop, true); window.addEventListener("click", leave, true);
    return () => { window.removeEventListener("beforeunload", unload); window.removeEventListener("popstate", pop, true); window.removeEventListener("click", leave, true); };
  }, [dirty]);
  async function execute(operation: Pending) {
    if (running.current) return;
    running.current = true; pending.current = operation; setOperationLabel(operation.label); setBusy(true); setBackgroundSave(["Automatic profile save", "My Games Save"].includes(operation.label)); setError(""); setMessage(operation.label + "…");
    try {
      const result = await operation.run();
      await operation.apply(result as never); publishProfileUpdated(); pending.current = null; setUncertain(false); setMessage(operation.label + " confirmed.");
      if (!["Automatic profile save", "My Games Save"].includes(operation.label)) profileToast.success(operation.label === "Automatic profile save" ? "Profile customization saved." : operation.label.endsWith(" upload") ? operation.label === "Character upload" ? "Character uploaded. Save character to apply it." : "Photo uploaded. Save profile to apply it." : operation.label + " confirmed.");
      return result;
    } catch (error) {
      const code = error instanceof ProfileClientError ? error.code : "UNKNOWN_OUTCOME";
      // No new mutation may replace an unresolved request. Retry keeps its exact key/body/file.
      // A received typed failure remains editable (uploads may have a terminal failure
      // receipt). Only response loss or reauthentication retains the exact request.
      setUncertain(["UNKNOWN_OUTCOME", "SESSION_EXPIRED"].includes(code));
      if (!["UNKNOWN_OUTCOME", "SESSION_EXPIRED"].includes(code)) pending.current = null;
      if (code === "REVISION_CONFLICT" && operation.profileBase) {
        setErrorCode(code);
        try {
          const saved = await profileFetch<Owner>("", "GET", undefined, operation.profileBase.ownerKey);
          setConflictBase(operation.profileBase); setConflictChoices({}); setLatest(saved);
          setError(""); setMessage("Changes from another tab are ready to review. Your draft is retained.");
          return;
        } catch (refreshError) {
          reportError(refreshError instanceof Error ? refreshError.message : "Could not load the latest saved profile. Your draft is retained.", "SERVICE_UNAVAILABLE");
          throw refreshError;
        }
      }
      reportError(error instanceof Error ? error.message : "Could not confirm the save. Your changes are retained.", code);
      setMessage(""); throw error;
    } finally { running.current = false; setBusy(false); setBackgroundSave(false); setOperationLabel(""); }
  }
  async function mutate<T>(label: string, path: string, method: string, body: object | FormData, apply: (value: T) => void | Promise<void>, onProgress?:(progress:UploadProgress)=>void) {
    if (pending.current || running.current) throw new ProfileClientError("UNKNOWN_OUTCOME");
    return execute({ label, run: () => profileFetch<T>(path, method, body, owner?.ownerKey, undefined, onProgress), apply: apply as Pending["apply"], ...(path === "" && method === "PATCH" && owner ? { profileBase: owner } : {}) });
  }
  function showRecoveryToast(message = error, code = errorCode) {
    const recover = (action: () => Promise<unknown>) => { void action().catch(error => reportError(error instanceof Error ? error.message : "The action could not be completed.", error instanceof ProfileClientError ? error.code : "SERVICE_UNAVAILABLE")); };
    const actions: NotificationAction[] = [];
    if (pending.current) {
      actions.push({ label: "Retry same request", onClick: () => { if (pending.current) recover(() => execute(pending.current!)); } });
      actions.push({ label: "Sign in", onClick: () => { window.open("/auth?next=%2Faccount%2Fprofile%2Fedit", "_blank", "noopener,noreferrer"); } });
    } else {
      if ((code === "DOB_CORRECTIONS_UNAVAILABLE" || code === "DOB_CHANGE_LIMIT_REACHED") && owner && draft?.identity.dob !== owner.profile.dob) actions.push({ label: "Use saved date", onClick: () => { setDraft(current => current ? { ...current, identity: { ...current.identity, dob: owner.profile.dob } } : current); setError(""); } });
      else if (automaticDirty) actions.push({ label: "Retry save", onClick: () => { failedAutomaticKey.current = null; setError(""); } });
      else if (libraryDirty) actions.push({ label: "Retry games", onClick: () => recover(() => saveLibrary()) });
      actions.push({ label: "Review saved", onClick: () => recover(async () => setLatest(await profileFetch<Owner>())) });
      actions.push({ label: "Reload data", onClick: () => { if (window.confirm("Discard all unsaved drafts and reload saved data?")) void load(); } });
    }
    profileToast.error(message, actions);
  }
  function reportError(message: string, code = "SERVICE_UNAVAILABLE") { setError(message); setErrorCode(code); showRecoveryToast(message, code); }
  function navigate(id: string) {
    const [requested, tab] = id.split(":");
    const section = profileSection(requested);
    const url = new URL(window.location.href);
    url.searchParams.set("section", section);
    for(const key of ["panel","connectionProvider","connectionFlow","connectionResult"])url.searchParams.delete(key);
    if (section === "account" && tab === "sign-in") url.searchParams.set("accountPane", "sign-in");
    else url.searchParams.delete("accountPane");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setEditorTab(tab || "profile");
    contentRef.current?.scrollTo({ top: 0 });
    if (section === "socials" && owner && !running.current) void refreshContacts().catch(error => reportError(error instanceof Error ? error.message : "Contacts unavailable."));
  }
  function updateDraft(patch: Partial<ProfileDraft>) { setDraft(current => current ? { ...current, ...patch } : current); if (!uncertain) setError(""); }
  const automaticSave = useEffectEvent(async () => {
    if (!owner || !draft || !automaticDirty || running.current || pending.current || failedAutomaticKey.current === automaticKey) return;
    if (!owner.exists) return;
    const snapshot = draft;
    const saved = fromBackend(owner);
    const candidate = profileSaveCandidate(snapshot, saved, "automatic");
    const body = { contractVersion: "member-profile-v2", profile: toBackend(candidate, owner), expectedRevision: owner.profileRevision, requestKey: crypto.randomUUID() };
    await mutate<Owner>("Automatic profile save", "", "PATCH", body, next => {
      failedAutomaticKey.current = null;
      setOwner(next);
      const normalized = fromBackend(next);
      setDraft(current => current ? { ...current, ...Object.fromEntries(Object.keys(automaticFields(snapshot)).map(key => {
        const field = key as keyof ReturnType<typeof automaticFields>;
        return [field, JSON.stringify(current[field]) === JSON.stringify(snapshot[field]) ? normalized[field] : current[field]];
      })) } : current);
    }).catch(() => { failedAutomaticKey.current = automaticKey; });
  });
  const profileExists = Boolean(owner?.exists);
  useEffect(() => {
    if (!profileExists || !automaticDirty || locked || error) return;
    const timer = window.setTimeout(() => void automaticSave(), 250);
    return () => window.clearTimeout(timer);
  }, [automaticKey, automaticDirty, locked, error, profileExists]);
  async function saveProfile() {
    if (!owner || !draft) return;
    const invalid = identityError(draft.identity);
    if (invalid) { reportError(invalid, "FIELD_INVALID"); return; }
    if (owner.exists && draft.identity.dob !== owner.profile.dob && (!owner.dobCorrectionsAvailable || (owner.dobChangesUsed ?? 0) >= 2)) {
      const code = owner.dobCorrectionsAvailable ? "DOB_CHANGE_LIMIT_REACHED" : "DOB_CORRECTIONS_UNAVAILABLE";
      reportError(errorMessage(code), code); return;
    }
    const snapshot = draft.identity;
    const body = { contractVersion: "member-profile-v2", profile: toBackend(profileSaveCandidate({ ...draft, identity: snapshot }, fromBackend(owner), "identity"), owner), expectedRevision: owner.profileRevision, requestKey: crypto.randomUUID() };
    await mutate<Owner>("Profile Save", "", "PATCH", body, next => { publishProfileUpdated();setOwner(next); setDraft(current => current ? { ...current, identity: JSON.stringify(current.identity) === JSON.stringify(snapshot) ? fromBackend(next).identity : current.identity } : current); });
  }
  async function saveMusic(remove = false) {
    if (!owner || !draft || locked || running.current || pending.current) return;
    const snapshot = remove ? "" : draft.spotify.trim();
    if (snapshot && !musicReference(snapshot)) {
      profileToast.error("Choose a JioSaavn song or enter a SoundCloud song link.");
      setDraft(current => current ? { ...current, spotify: "" } : current); return;
    }
    if (!owner.exists) { profileToast.info("Save your profile details before saving music."); return; }
    const saved = fromBackend(owner);
    if (snapshot === saved.spotify) { if (remove) updateDraft({ spotify: "" }); return; }
    const body = { contractVersion: "member-profile-v2", profile: toBackend(profileSaveCandidate({ ...draft, spotify: snapshot }, saved, "music"), owner), expectedRevision: owner.profileRevision, requestKey: crypto.randomUUID() };
    await mutate<Owner>(remove ? "Music removed" : "Music saved", "", "PATCH", body, next => {
      setOwner(next);
      setDraft(current => current ? { ...current, spotify: remove || current.spotify.trim() === snapshot ? fromBackend(next).spotify : current.spotify } : current);
    });
  }
  function cancelMusic() {
    if (!owner || locked) return;
    updateDraft({ spotify: fromBackend(owner).spotify });
  }
  async function saveCharacter() {
    if (!owner || !draft || !characterDirty || running.current || pending.current) return;
    if (!owner.exists) { profileToast.info("Save your Profile details once before saving a character. Your character draft is preserved."); return; }
    const snapshot = draft.character;
    const body = { contractVersion: "member-profile-v2", profile: toBackend(profileSaveCandidate(draft, fromBackend(owner), "character"), owner), expectedRevision: owner.profileRevision, requestKey: crypto.randomUUID() };
    await mutate<Owner>("Character Save", "", "PATCH", body, next => {
      setOwner(next);
      setDraft(current => current ? { ...current, character: sameCharacter(current.character, snapshot) ? fromBackend(next).character : current.character } : current);
    });
  }
  function cancelCharacter() {
    if (!owner) return;
    setDraft(current => current ? { ...current, character: fromBackend(owner).character } : current);
    if (!uncertain) setError("");
  }
  async function savePosterLayout() {
    if (!owner || !draft || !posterDirty || locked || running.current || pending.current) return;
    if (!owner.exists) { profileToast.info("Save your profile details before arranging its download image."); return; }
    const snapshot = draft.posterLayout ?? null;
    const body = { contractVersion: "member-profile-v2", profile: toBackend(profileSaveCandidate(draft, fromBackend(owner), "poster"), owner), expectedRevision: owner.profileRevision, requestKey: crypto.randomUUID() };
    await mutate<Owner>("Image layout", "", "PATCH", body, next => {
      setOwner(next);
      setDraft(current => current ? { ...current, posterLayout: snapshotKey(current.posterLayout ?? null) === snapshotKey(snapshot) ? next.profile.posterLayout ?? null : current.posterLayout } : current);
    });
  }
  function cancelPosterLayout() {
    if (!owner || locked) return;
    updateDraft({ posterLayout: owner.profile.posterLayout ?? null });
  }
  async function saveLibrary(nextRecords = records) {
    if (!owner) return;
    const body = { records: libraryToBackend(nextRecords, owner.library), expectedRevision: owner.libraryRevision, requestKey: crypto.randomUUID() };
    await mutate<{ progress: Owner["progress"]; records: BackendRecord[]; revision: number; profileRevision: number; favouriteGameIds: string[] }>("My Games Save", "/library", "PATCH", body, next => {
      setOwner(current => current ? { ...current, progress: next.progress, library: next.records, libraryRevision: next.revision,
        // Library Save rebuilds public stats. Do not bless a newer profile from another tab
        // with a revision whose identity/content this editor has never loaded.
        profileRevision: next.profileRevision === current.profileRevision + 1 || next.profileRevision === current.profileRevision ? next.profileRevision : current.profileRevision,
        profile: { ...current.profile, favouriteGameIds: next.favouriteGameIds } } : current);
      failedLibraryKey.current = null;
      setRecords(current => acknowledgeSnapshot(current, nextRecords, libraryFromBackend(next.records)));
      setDraft(current => current ? { ...current, favorites: current.favorites.filter(id => next.records.some(record => record.gameId === id)) } : current);
    });
  }
  function updateLibrary(nextRecords: LibraryRecord[]) {
    if (uncertain || latest) return;
    failedLibraryKey.current = null;
    setRecords(nextRecords);
  }
  const libraryKey = JSON.stringify(records);
  useEffect(() => {
    if (!libraryDirty || busy || uncertain || latest || error || failedLibraryKey.current === libraryKey) return;
    const timer = window.setTimeout(() => { if (running.current || pending.current) return; void saveLibrary(records).catch(() => { failedLibraryKey.current = libraryKey; }); }, 250);
    return () => window.clearTimeout(timer);
    // The snapshot and current revisions are read on each render after the previous save completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryKey, libraryDirty, busy, uncertain, latest, error, owner?.libraryRevision]);
  async function refreshContacts(discardGroups = false) {
    const next = await profileFetch<Contacts>("/groups", "GET", undefined, owner?.ownerKey);
    if (groupsDirty && !discardGroups) {
      const accepted = directoryFrom(next).friends;
      setContacts({ ...next, revision: contacts!.revision, groups: contacts!.groups });
      setDirectory(current => ({ ...directoryFrom(next), groups: current.groups.map(group => ({ ...group, members: group.members.filter(member => accepted.includes(member)) })) }));
    } else { setContacts(next); setDirectory(directoryFrom(next)); }
  }
  const refreshSocialContacts = useEffectEvent(() => {
    if (owner && !running.current && !pending.current) void refreshContacts().catch(() => {});
  });
  useEffect(() => {
    const refresh = () => refreshSocialContacts();
    window.addEventListener("infirals:contacts-refresh", refresh);
    return () => window.removeEventListener("infirals:contacts-refresh", refresh);
  }, []);
  async function friend(username: string, action: FriendAction) {
    if (!contacts) return;
    const target = contacts.friends.find(friend => friend.username === username)?.targetId ?? contacts.blocks.find(block => block.targetId === username || block.username === username)?.targetId;
    await mutate("Friend action", "/friends", "POST", { action, ...(action === "send" ? { targetUsername: username } : { targetId: target }), requestKey: crypto.randomUUID() }, async () => { await refreshContacts(); window.dispatchEvent(new Event("infirals:notifications-updated")); });
  }
  async function saveGroups() {
    if (!contacts) return;
    const groups = directory.groups.map(group => ({ id: group.id, name: group.name, friendIds: group.members.map(name => contacts.friends.find(friend => friend.username === name)?.targetId ?? name) }));
    await mutate("Groups Save", "/groups", "PATCH", { groups, expectedRevision: contacts.revision, requestKey: crypto.randomUUID() }, () => refreshContacts(true));
  }
  async function upload(file: File, kind: "avatar" | "character", crop: Crop, onProgress?:(progress:UploadProgress)=>void) {
    const body = new FormData(); body.set("file", file); body.set("kind", kind); body.set("crop", JSON.stringify(crop)); body.set("requestKey", crypto.randomUUID());
    const result = await mutate<{ assetId: string; readyPreview: string }>(kind === "character" ? "Character upload" : "Photo upload", "/assets", "POST", body, value => {
      staged.current.add(value.assetId);
      // Upload stages a ready asset. The editor applies it to its own draft only.
    }, onProgress);
    return (result as { readyPreview: string }).readyPreview;
  }
  function cancelProfile() {
    if (!owner) return;
    setDraft(current => current ? { ...current, identity: fromBackend(owner).identity } : current); setError(""); setMessage("Profile details discarded.");
  }
  function combineProfileChanges() {
    if (!owner || !draft || !latest || !conflictBase || latest.ownerKey !== owner.ownerKey) return;
    const merged = mergeProfileDraft(fromBackend(conflictBase), draft, fromBackend(latest), conflictChoices);
    if (merged.conflicts.some(field => !conflictChoices[field.key])) return;
    // Rebase only the profile. Other editable resources keep their own revisions.
    setOwner({ ...latest, library: libraryDirty ? owner.library : latest.library, libraryRevision: libraryDirty ? owner.libraryRevision : latest.libraryRevision, groupsRevision: owner.groupsRevision, preferences: owner.preferences });
    if (!libraryDirty) setRecords(libraryFromBackend(latest.library));
    setDraft(merged.draft); setLatest(null); setConflictBase(null); setConflictChoices({});
    failedAutomaticKey.current = null; setError(""); setMessage("Changes combined. Save your profile, character or music when ready.");
    profileToast.info("Changes combined. Your draft is retained. Save when ready.");
  }
  if (waitingForProfile) return setProfileLoading ? null : <ProfileWorkspaceLoading cardFontClassName={cardFontClassName} />;
  if (!owner || !draft || !contacts) return <main id="main" className={`${pageDesign.page} ${live.loading} ${live.workspace} ${cardFontClassName}`}><ProfileGlassCard><h1>{loading ? "Loading your profile…" : "Profile unavailable"}</h1><p role={error ? "alert" : "status"}>{error || "Checking your saved profile, library and private preferences."}</p>{!loading && <button onClick={() => void load()}>Retry loading</button>}<Link href="/auth?next=%2Faccount%2Fprofile%2Fedit" target="_blank">Sign in</Link><Link href="/">Back home</Link></ProfileGlassCard></main>;
  const publicSocials = { ...Object.fromEntries(Object.entries(draft.socials).filter(([id]) => id !== "discord")), ...(owner.discord?.visible ? { discord: { username: owner.discord.username, url: owner.discord.url, verified: true } } : {}) };
  const runtime = { ...catalog, importSteam: async (appids: number[], requestKey: string, refresh = false) => {
    if(libraryDirty)throw new ProfileClientError("SAVE_GAMES_FIRST");
    await mutate<Owner>(refresh ? "Steam sync" : "Steam import", refresh ? "/steam-import/refresh" : "/steam-import/commit", "POST", {appids,expectedRevision:owner.libraryRevision,requestKey}, next => {
      setOwner(next);setRecords(libraryFromBackend(next.library));
      setCatalog(current=>({...current,gameIds:[...new Set([...current.gameIds,...next.library.map(game=>game.gameId)])]}));
      setDraft(current=>current?{...current,favorites:fromBackend(next).favorites}:current);
    });
  }, discord: owner.discord ?? null, setDiscordVisible: async (visible: boolean) => {
    await mutate<Owner>("Discord public visibility", "/discord-visibility", "POST", { visible }, next => { setOwner(current => current ? { ...current, progress: next.progress, discord: next.discord ?? null } : current); });
  }, refreshDiscord: async () => {
    const next = await profileFetch<Owner>("", "GET", undefined, owner.ownerKey);
    setOwner(current => current ? { ...current, discord: next.discord ?? null } : current);
  }, navigate, ownerKey: owner.ownerKey, defaultAvatarURL: owner.defaultAvatarURL, notifications, savedNotifications: owner.preferences.notifications, setNotifications, busy: locked, favoriteSaving: Boolean(!error && !uncertain && owner && draft && snapshotKey(draft.favorites)!==snapshotKey(fromBackend(owner).favorites)), librarySaving: (!error && !uncertain && libraryDirty) || (busy && operationLabel === "My Games Save"), upload, friend, saveConnection: async (provider: string, flowId: string) => {
    await mutate<Owner>("Save connection", `/connections/${provider}/save`, "POST", { flowId }, next => {
      setOwner(next);
      const saved = fromBackend(next);
      const group = Object.hasOwn(saved.gaming, provider) ? "gaming" : "socials";
      setDraft(current => current ? { ...current, [group]: { ...current[group], [provider]: saved[group][provider] } } : current);
    });
  }, saveManualLink: async (provider: string, label: string, url: string, count: number | null) => {
    await mutate<Owner>("Save manual connection", "/connections/manual-link", "POST", { provider,label,url,count }, next => {
      setOwner(next);
      const saved=fromBackend(next),group=Object.hasOwn(saved.gaming,provider)?"gaming":"socials";
      setDraft(current=>current?{...current,[group]:{...current[group],[provider]:saved[group][provider]}}:current);
    });
  }, saveManualCount: async (provider: string, count: number | null, label: string, url: string) => {
    await mutate<Owner>("Save follower count", "/connections/manual-count", "POST", { provider, count, label, url }, next => {
      setOwner(next);
      setDraft(current => current ? { ...current, socials: { ...current.socials, [provider]: fromBackend(next).socials[provider] } } : current);
    });
  }, disconnect: async (provider: string) => {
    await mutate("Disconnect", "/connections/disconnect", "POST", { provider, requestKey: crypto.randomUUID() }, async () => {
      const next = await profileFetch<Owner>("", "GET", undefined, owner.ownerKey);
      setOwner(next);
      setDraft(current => current ? { ...current, socials: fromBackend(next).socials, gaming: fromBackend(next).gaming } : current);
    });
  }, nextRenameAt: owner.nextRenameAt, rename: async (username: string) => {
    await mutate<{ username: string; nextRenameAt: string }>("Username Save", "/username", "POST", { username, expectedUsername: owner.username, requestKey: crypto.randomUUID() }, next => { setOwner(current => current ? { ...current, username: next.username, nextRenameAt: next.nextRenameAt } : current); });
  }, birthday, savedBirthday: owner.preferences.birthdayWishes, setBirthday, savePreferences: async (candidate?:{birthday?:boolean;notifications?:NotificationPreferences}) => {
    await mutate<Owner["preferences"]>("Notification preferences", "/preferences", "PATCH", { birthdayWishes: candidate?.birthday??birthday, notifications:candidate?.notifications??notifications, expectedRevision: owner.preferences.revision, requestKey: crypto.randomUUID() }, next => { setOwner(current => current ? { ...current, preferences: next } : current); setBirthday(next.birthdayWishes); setNotifications(next.notifications);window.dispatchEvent(new Event("infirals:notifications-updated")); });
  } };
  const safe = (action: () => Promise<unknown>) => { void action().catch(() => {}); };
  const conflictReview = latest && conflictBase ? mergeProfileDraft(fromBackend(conflictBase), draft, fromBackend(latest), conflictChoices) : null;
  return <ProfileRuntimeContext.Provider value={runtime}><ProfileWorkspace theme={draft.theme} cardFontClassName={cardFontClassName}>
    <div className={styles.shell} data-profile-shell data-panel={active}><ProfileSidebar reduceEffects={false} activeNav={active} onNavigate={navigate} /><div ref={contentRef} className={`${styles.content} ${live.revealContent}`} data-profile-content>
      <span className={live.screenReaderStatus} role="status" aria-live="polite">{message}</span>
      <ProfilePanelStack disabled={uncertain || Boolean(latest) || (busy && !backgroundSave)}>
        {active === "overview" && <div className={styles.ownerView} data-owner-panel="overview"><ProfileGlassOverview onAdd={navigate} completedWebsiteTasks={[]} progress={{...owner.progress,unlocked:owner.progress.achievements.filter(item=>item.unlocked).length,achievementTotal:owner.progress.achievements.length}} quote={draft.identity.bio} displayName={draft.identity.displayName} spotify={fromBackend(owner).spotify} records={libraryFromBackend(owner.library)} character={draft.character} socialConnections={publicSocials} active reduceEffects={false} /><ProfileGameCollections onAdd={navigate} onEditGame={() => navigate("favourites")} displayName={owner.username} selectedIds={draft.favorites} socialConnections={publicSocials} connections={draft.gaming} onConnectionsChange={value => updateDraft({ gaming: value })} records={libraryFromBackend(owner.library)} /></div>}
        {active === "public-profile" && <div className={styles.ownerView}><ProfilePublicProfile posterEditor={<ProfilePosterEditor available={owner.posterLayoutsAvailable === true} username={owner.username} layout={draft.posterLayout} dirty={posterDirty} busy={locked} disabled={!owner.exists} onChange={value => updateDraft({ posterLayout: value })} onSave={() => safe(savePosterLayout)} onCancel={cancelPosterLayout}/>} savedSpotify={fromBackend(owner).spotify} musicBusy={locked} onMusicSave={() => safe(() => saveMusic())} onMusicCancel={cancelMusic} onMusicRemove={() => safe(() => saveMusic(true))} characterDirty={characterDirty} onCharacterSave={() => safe(saveCharacter)} onCharacterCancel={cancelCharacter} editorTab={editorTab} records={libraryFromBackend(owner.library)} selectedIds={draft.favorites} onFavoritesSave={value => updateDraft({ favorites: value })} username={owner.username} identity={draft.identity} reviewState="Populated" onProfileSave={value => updateDraft({ identity: value })} spotify={draft.spotify} onSpotifyChange={value => updateDraft({ spotify: value })} dirty={identityDirty} dobCorrectionsAvailable={owner.dobCorrectionsAvailable ?? false} dobChangesUsed={owner.dobChangesUsed ?? 0} savedDob={owner.exists ? owner.profile.dob : ""} onSave={() => safe(saveProfile)} onCancel={cancelProfile} exists={owner.exists} visitorHref={`/u/${encodeURIComponent(owner.username)}`} theme={draft.theme} onThemeChange={value => updateDraft({ theme: value })} character={draft.character} onCharacterChange={value => updateDraft({ character: value })} socialConnections={draft.socials} gameConnections={draft.gaming} onSocialChange={value => updateDraft({ socials: value })} onGameChange={value => updateDraft({ gaming: value })} /></div>}
        {active === "favourites" && <div className={styles.ownerView}><ProfileMyGames selectedIds={draft.favorites} records={records} onRecordsChange={updateLibrary} connections={draft.gaming} displayName={owner.username} /></div>}
        {active === "socials" && <div className={styles.ownerView}>{groupsDirty && <div className={live.actions}><button disabled={!groupsDirty} onClick={() => setDirectory(current => ({ ...current, groups: directoryFrom(contacts).groups }))}>Cancel groups</button><button disabled={!groupsDirty} onClick={() => safe(saveGroups)}>Save groups</button></div>}<ProfileSocials directory={directory} onChange={setDirectory} username={owner.username} /></div>}
        {isProfileSettingsId(active) && <div className={styles.ownerView}><ProfileSettings key={owner.username} section={active} displayName={owner.username} onUsernameChange={() => {}} onNavigate={navigate} /></div>}
        {active === "progress" && <div className={styles.ownerView} data-owner-panel="panel"><ProfileProgress onMission={navigate} progress={owner.progress} busy={busy} onClaim={() => mutate("Claim daily XP", "/progress/claim", "POST", {}, (progress: Owner["progress"]) => setOwner(current => current ? {...current, progress} : current))} /></div>}
        {["coins", "redeem"].includes(active) && <div className={styles.ownerView} data-owner-panel="panel"><section className={styles.lockedSection}><LockSimple size={48} weight="light" aria-hidden="true" /><p>Coming soon</p></section></div>}
      </ProfilePanelStack>
    </div><ProfileSocialRail directory={directory} onDirectoryChange={setDirectory} onReviewStatus={error ? () => showRecoveryToast() : undefined} xpFill={owner.progress.fill} level={owner.progress.level} displayName={draft.identity.displayName} avatar={fromBackend(owner).identity.avatar || owner.defaultAvatarURL} friends={directory.friends} avatars={directory.avatars} pendingRequests={directory.requests.length} onSocials={() => navigate("socials")} onEditProfile={() => navigate("public-profile")} onBeforeSignOut={() => !dirty || window.confirm("You have unsaved changes or an unresolved request. Discard and sign out?")} /></div><ProfileMobileNavigation active={active} onNavigate={navigate} />
    <Dialog.Root open={Boolean(latest)} onOpenChange={open => { if (!open) { if (conflictBase) setError("Review updates from another tab before saving. Your draft is retained."); setLatest(null); setConflictBase(null); setConflictChoices({}); } }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={`${styles.dialog} ${live.preview} ${conflictReview ? live.conflictDialog : ""}`} style={{ "--profile-theme-start": draft.theme.start, "--profile-theme-end": draft.theme.end, "--profile-text-color": draft.theme.text, ...(conflictReview ? { background: `linear-gradient(125deg,${draft.theme.start},${draft.theme.end})` } : {}) } as CSSProperties}><div className={styles.dialogHeader}><Dialog.Title>{conflictReview ? "Review tab changes" : "Latest saved profile"}</Dialog.Title><Dialog.Close aria-label="Close preview"><X size={20} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>{conflictReview ? "Your draft is safe. Choose what to keep where both tabs changed the same field." : "Your draft has been retained. Reload saved data to discard it."}</Dialog.Description>
      {conflictReview ? <div className={live.conflictReview}>
        <div className={live.conflictFields}>{conflictReview.conflicts.length ? conflictReview.conflicts.map(field => <fieldset key={field.key}><legend>{field.label}</legend><label><input type="radio" name={`conflict-${field.key}`} checked={conflictChoices[field.key] === "mine"} onChange={() => setConflictChoices(current => ({ ...current, [field.key]: "mine" }))} /><span><strong>This tab</strong><span>{field.mine}</span></span></label><label><input type="radio" name={`conflict-${field.key}`} checked={conflictChoices[field.key] === "saved"} onChange={() => setConflictChoices(current => ({ ...current, [field.key]: "saved" }))} /><span><strong>Latest saved</strong><span>{field.saved}</span></span></label></fieldset>) : <p>Different fields changed. Both sets of edits can be kept.</p>}</div>
        <div className={live.conflictFooter}><p>After combining, use Save for profile details, character, music or the download image layout. Other customizations save automatically.</p>
        <button type="button" disabled={busy || conflictReview.conflicts.some(field => !conflictChoices[field.key])} onClick={combineProfileChanges}>Combine changes</button></div>
      </div> : latest && <><p>Saved revision {latest.profileRevision}: {latest.profile.displayName}</p><p>{latest.profile.bio}</p><button onClick={() => { setLatest(null); setConflictBase(null); void load(); }}>Discard drafts and load saved version</button></>}
    </ProfileDialogContent></Dialog.Portal></Dialog.Root>
    {busy && ["Profile Save","Character Save"].includes(operationLabel) && <div className={live.savingOverlay} aria-label="Saving profile changes"><ProfileLoadingIndicator label={operationLabel === "Character Save" ? "Saving character…" : "Saving profile…"}/></div>}
  </ProfileWorkspace></ProfileRuntimeContext.Provider>;
}











