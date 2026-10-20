"use client";
import { blockAvatarURL } from "@/lib/profile-avatar.mjs";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { Popover } from "radix-ui";
import { Check, GearSix, LockSimple, PencilSimple, X } from "@phosphor-icons/react";
import { sameCharacter } from "./profile-save-scopes";
import { profileToast } from "./profile-toast";
import { ProfileWorkspace, ProfilePanelStack } from "./profile-workspace";
import { SteamLogoIcon, XboxLogoIcon } from "@/components/brand-icons";
import { boundedPercent, type GameProgress } from "./dashboard-model";
import styles from "./owner-dashboard.module.css";
import { ProfileMobileNavigation } from "./profile-mobile-navigation";
import { getWebsiteProgress } from "./profile-website-progress-model";
import { ProfileSocialRail } from "./profile-social-rail";
import { ProfileSidebar } from "./profile-sidebar";
import { ProfileGlassOverview } from "./profile-glass-overview";
import { ProfileGameCollections } from "./profile-game-collections";
import { ProfilePublicProfile } from "./profile-public-profile";
import { ProfileSettings } from "./profile-settings";
import { isProfileSettingsId } from "./profile-settings-model";
import { ProfileMyGames } from "./profile-my-games";
import { ProfileLoadingIndicator } from "./profile-panel-states";
import { profileReviewPolicy } from "./profile-review-state";
import { ProfileVisitor } from "./profile-visitor";
import { publicProfile, musicReference, type ProfileDraft } from "./profile-save-model";
import { ProfileCheckbox, ProfileSelect, stringOptions } from "./profile-form-controls";
import { emptyIdentity } from "./profile-identity-model";
import { ProfileSocials, type SocialDirectory } from "./profile-socials";
import { gameRanks, libraryGame, type LibraryRecord } from "./profile-games-model";
import { readPreviewGamertags, savePreviewGamertags } from "./profile-gamertags";
import { defaultProfileTheme, initialGameConnections, initialSocialConnections, type ProfileCharacter, type ProfileConnectionMap } from "./profile-editor-model";

const initialProgress: Record<string, GameProgress> = {
  valorant: { completion: 45, playtime: "100+", status: "Playing" },
  cyberpunk: { completion: 64, playtime: "50+", status: "Playing" },
  elden: { completion: 38, playtime: "50+", status: "Playing" },
  rdr: { completion: 100, playtime: "100+", status: "Played" },
  hades: { completion: 100, playtime: "10+", status: "Played" },
};
type Modal = string | null;

export function OwnerDashboard({ cardFontClassName = "" }: { cardFontClassName?: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [activeNav, setActiveNav] = useState("overview");
  const [editorTab, setEditorTab] = useState("profile");
  const [completedWebsiteTasks] = useState<string[]>([]);
  const [gameLibrary, setGameLibrary] = useState<LibraryRecord[]>([]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const tags = readPreviewGamertags();
      setGameLibrary(records => records.map(record => libraryGame(record)?.category === "FPS" && Object.hasOwn(tags, record.gameId) ? { ...record, username: tags[record.gameId] } : record));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);
  const libraryGames = gameLibrary.flatMap(record => { const game = libraryGame(record); return game ? [game] : []; });
  const [theme, setTheme] = useState(defaultProfileTheme);
  const [character, setCharacter] = useState<ProfileCharacter>({ id: "none", name: "No character", category: "Others", src: null });
  const [savedCharacter, setSavedCharacter] = useState<ProfileCharacter>({ id: "none", name: "No character", category: "Others", src: null });
  const characterDirty = !sameCharacter(character, savedCharacter);
  const [socialConnections, setSocialConnections] = useState<ProfileConnectionMap>(initialSocialConnections);
  const [gameConnections, setGameConnections] = useState<ProfileConnectionMap>(initialGameConnections);
  const editingSection = activeNav !== "overview";
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reduceEffects, setReduceEffects] = useState(false);
  const [reviewState, setReviewState] = useState("Populated");
  const { comingSoon, loading, error: reviewError, empty: reviewEmpty } = profileReviewPolicy(activeNav, reviewState);
  const visibleLibrary = reviewEmpty ? [] : gameLibrary;
  const [displayName, setDisplayName] = useState("player_one");
  const [identity, setIdentity] = useState(emptyIdentity);
  const [directory, setDirectory] = useState<SocialDirectory>({ friends: [], groups: [], requests: [], blocked: [] });
  const [spotify, setSpotify] = useState("");
  const [savedMusic, setSavedMusic] = useState("");
  const [savedProfile, setSavedProfile] = useState<ProfileDraft | null>(null);
  const [dobChangesUsed, setDobChangesUsed] = useState(0);
  const [visitor, setVisitor] = useState(false);
  const currentProfile: ProfileDraft = { identity, theme, character, socials: socialConnections, gaming: gameConnections, favorites: selectedGameIds, spotify: savedMusic };
  const initialProfile: ProfileDraft = { identity: emptyIdentity, theme: defaultProfileTheme, character: { id: "none", name: "No character", category: "Others", src: null }, socials: {}, gaming: {}, favorites: [], spotify: "" };
  const identityDirty = JSON.stringify(identity) !== JSON.stringify((savedProfile ?? initialProfile).identity);
  const dirty = identityDirty || characterDirty || spotify !== savedMusic;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const leave = (event: MouseEvent) => { const link = (event.target as Element).closest("a"); if (link && !link.target && link.origin === location.origin && link.pathname !== location.pathname && !window.confirm("You have unsaved profile changes. Discard and leave?")) event.preventDefault(); };
    window.addEventListener("beforeunload", warn); document.addEventListener("click", leave, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", leave, true); };
  }, [dirty]);
  function saveProfile() { const next = { ...currentProfile, identity: { ...identity, displayName: identity.displayName.trim(), firstName: identity.firstName.trim(), lastName: identity.lastName.trim(), bio: identity.bio.trim(), location: identity.location.trim() }, favorites: selectedGameIds.filter(id => gameLibrary.some(game => game.gameId === id)), spotify: savedMusic }; if (savedProfile && next.identity.dob !== savedProfile.identity.dob) setDobChangesUsed(count => Math.min(2, count + 1)); setIdentity(next.identity); setSavedProfile(structuredClone(next)); }
  function cancelProfile() { setIdentity({ ...(savedProfile ?? initialProfile).identity }); }
  function saveMusic(remove = false) {
    const next = remove ? "" : musicReference(spotify)?.url;
    if (next === undefined && spotify.trim()) { profileToast.error("Enter a valid music link."); setSpotify(""); return; }
    const value = next ?? "";
    setSavedMusic(value); setSpotify(value);
    setSavedProfile(current => current ? { ...current, spotify: value } : current);
  }
  function saveCharacter() { setSavedCharacter({ ...character }); profileToast.success("Character saved."); }
  function cancelCharacter() { setCharacter({ ...savedCharacter }); }
  const progress: Record<string, GameProgress> = Object.fromEntries(gameLibrary.map(record => [record.gameId, { completion: record.completion ?? 0, playtime: record.hours === null ? null : `${record.hours}`, status: record.status }]));
  const [gameDraft, setGameDraft] = useState<GameProgress>(initialProgress.valorant);
  const [gameRankDraft, setGameRankDraft] = useState("Unranked");
  const [modal, setModal] = useState<Modal>(null);
  const [syncNote, setSyncNote] = useState("");
  const dialogTrigger = useRef<HTMLElement | null>(null);
  const currentGame = libraryGames.find(g => g.id === modal);

  function openModal(id: string) {
    dialogTrigger.current = document.activeElement as HTMLElement;
    setSyncNote("");
    if (progress[id]) { setGameDraft({ ...progress[id] }); setGameRankDraft(gameLibrary.find(record => record.gameId === id)?.rank || "Unranked"); }
    setModal(id);
  }
  function navigate(id: string) { setActiveNav(id); setEditorTab("profile"); contentRef.current?.scrollTo({ top: 0 }); }
  function addFromEmpty(target: string) { const [section, tab] = target.split(":"); setReviewState("Populated"); navigate(section); if (tab) setEditorTab(tab); }
  function updateVisibleLibrary(next: LibraryRecord[]) { if (reviewEmpty) { updateLibrary([...gameLibrary.filter(record => !next.some(item => item.gameId === record.gameId)), ...next]); setReviewState("Populated"); } else updateLibrary(next); }
  function updateLibrary(next: LibraryRecord[]) {
    savePreviewGamertags(next);
    setGameLibrary(next);
    setSelectedGameIds(current => { const slots = current.map(id => next.some(record => record.gameId === id) ? id : ""); while (slots.length && !slots[slots.length - 1]) slots.pop(); return slots; });
  }
  function saveModal(event: FormEvent) {
    event.preventDefault();
    if (!currentGame || (JSON.stringify(gameDraft) === JSON.stringify(progress[currentGame.id]) && gameRankDraft === (gameLibrary.find(record => record.gameId === currentGame.id)?.rank || "Unranked"))) return;
    if (currentGame) setGameLibrary(values => values.map(record => record.gameId === currentGame.id ? { ...record, mode: "manual", completion: currentGame.ranked ? null : gameDraft.completion, rank: currentGame.ranked ? gameRankDraft : "", hours: gameDraft.playtime === null ? null : Number.parseFloat(gameDraft.playtime), status: gameDraft.status } : record));
    setModal(null);
  }
  if (visitor && savedProfile) return <ProfileVisitor profile={publicProfile(savedProfile, gameLibrary.map(record => record.gameId))} username={displayName} records={gameLibrary} fontClass={cardFontClassName} onBack={() => setVisitor(false)} />;
  return <ProfileWorkspace theme={theme} cardFontClassName={cardFontClassName} reduceEffects={reduceEffects}>

    <div className={styles.shell} data-panel={activeNav}>
      <ProfileSidebar reduceEffects={reduceEffects} activeNav={activeNav} onNavigate={navigate} />
      <div ref={contentRef} className={styles.content} id="overview">
        {comingSoon && <section className={styles.lockedSection} aria-label={activeNav === "coins" ? "Top up coming soon" : "Redeem coming soon"}><LockSimple size={48} weight="light" aria-hidden="true" /><p>Coming soon</p></section>}
        {loading && <ProfileLoadingIndicator reduceEffects={reduceEffects} />}
        {reviewError && <div className={styles.inlineError} role="alert"><span>Could not load updates. Your current cards are preserved.</span><button onClick={() => setReviewState("Populated")}>Retry</button></div>}
        <ProfilePanelStack hidden={comingSoon || loading}>
        <div className={styles.ownerView} data-owner-panel="panel" hidden={activeNav !== "progress"}><section className={styles.lockedSection}><LockSimple size={48} weight="light" aria-hidden="true" /><span className={styles.srOnly}>Progress</span><p>Coming soon</p></section></div>
        <div className={styles.ownerView} data-owner-panel="overview" hidden={editingSection}><ProfileGlassOverview empty={reviewEmpty} onAdd={addFromEmpty} completedWebsiteTasks={completedWebsiteTasks} quote={identity.bio} displayName={identity.displayName || displayName} spotify={savedMusic} records={visibleLibrary} character={character} socialConnections={reviewEmpty ? {} : socialConnections} active={!editingSection && !comingSoon && reviewState === "Populated"} reduceEffects={reduceEffects} /><ProfileGameCollections onAdd={addFromEmpty} onEditGame={openModal} displayName={displayName} selectedIds={selectedGameIds} socialConnections={reviewEmpty ? {} : socialConnections} connections={reviewEmpty ? {} : gameConnections} onConnectionsChange={setGameConnections} records={visibleLibrary} /></div>
        <div className={styles.ownerView} hidden={activeNav !== "public-profile"}><ProfilePublicProfile savedSpotify={savedMusic} onMusicSave={() => saveMusic()} onMusicCancel={() => setSpotify(savedMusic)} onMusicRemove={() => saveMusic(true)} characterDirty={characterDirty} onCharacterSave={saveCharacter} onCharacterCancel={cancelCharacter} editorTab={editorTab} records={gameLibrary} selectedIds={selectedGameIds} onFavoritesSave={setSelectedGameIds} username={displayName} identity={identity} reviewState={reviewState} onProfileSave={setIdentity} spotify={spotify} onSpotifyChange={setSpotify} dirty={identityDirty} dobChangesUsed={dobChangesUsed} savedDob={savedProfile?.identity.dob ?? ""} onSave={saveProfile} onCancel={cancelProfile} exists={Boolean(savedProfile)} onVisitor={() => setVisitor(true)} theme={theme} onThemeChange={setTheme} character={character} onCharacterChange={setCharacter} socialConnections={socialConnections} gameConnections={gameConnections} onSocialChange={setSocialConnections} onGameChange={setGameConnections} /></div>
        <div className={styles.ownerView} hidden={!isProfileSettingsId(activeNav)}><ProfileSettings onNavigate={addFromEmpty} section={isProfileSettingsId(activeNav) ? activeNav : "account"} displayName={displayName} onUsernameChange={setDisplayName} /></div>
        <div className={styles.ownerView} hidden={activeNav !== "socials"}><ProfileSocials directory={reviewEmpty ? {friends:[],groups:[],requests:[],blocked:[]} : directory} onChange={value => { setDirectory(reviewEmpty ? { requests:value.requests, blocked:value.blocked, friends:[...new Set([...directory.friends,...value.friends])], groups:[...directory.groups.filter(group => !value.groups.some(item => item.id === group.id)),...value.groups] } : value); if (reviewEmpty) setReviewState("Populated"); }} username={displayName} /></div>
        <div className={styles.ownerView} hidden={activeNav !== "favourites"}><ProfileMyGames selectedIds={selectedGameIds} records={visibleLibrary} onRecordsChange={updateVisibleLibrary} connections={gameConnections} displayName={displayName} /></div>
        </ProfilePanelStack>
      </div>
      <ProfileSocialRail directory={directory} onDirectoryChange={setDirectory} xpFill={getWebsiteProgress(completedWebsiteTasks).fill} level={getWebsiteProgress(completedWebsiteTasks).current.level} displayName={identity.displayName || displayName} avatar={(savedProfile ?? initialProfile).identity.avatar || blockAvatarURL((savedProfile ?? initialProfile).identity.blockAvatar)} friends={directory.friends} pendingRequests={directory.requests.length} onSocials={() => { setReviewState("Populated"); navigate("socials"); }} onEditProfile={() => { setReviewState("Populated"); navigate("public-profile"); }} />
    </div>
    <ProfileMobileNavigation active={activeNav} onNavigate={navigate} />
    <Popover.Root open={reviewOpen} onOpenChange={setReviewOpen}><Popover.Trigger className={styles.reviewTrigger} aria-label="Open view controls"><GearSix size={17} aria-hidden="true" /><span>View</span></Popover.Trigger><Popover.Portal><Popover.Content className={styles.reviewPopover} side="top" align="end" sideOffset={10} collisionPadding={12} aria-label="View controls"><div><strong>View controls</strong><Popover.Close className={styles.iconButton} aria-label="Close view controls"><X size={16} aria-hidden="true" /></Popover.Close></div><label htmlFor="review-state">Review state</label><ProfileSelect id="review-state" label="Review state" value={reviewState} onChange={setReviewState} options={stringOptions(["Populated", "Empty", "Loading", "Error", "Save error", "Revision conflict", "Expired session"])} /><div className={styles.reduceEffects}><ProfileCheckbox label="Reduced motion" checked={reduceEffects} onChange={setReduceEffects} /><span>Reduced motion</span></div></Popover.Content></Popover.Portal></Popover.Root>
    <Dialog.Root open={modal !== null} onOpenChange={open => { if (!open) setModal(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog} onCloseAutoFocus={e => { e.preventDefault(); if (dialogTrigger.current?.isConnected && dialogTrigger.current.getClientRects().length) dialogTrigger.current.focus(); else document.querySelector<HTMLButtonElement>('button[aria-label="Expand navigation"]')?.focus(); }}><div className={styles.dialogHeader}><div><Dialog.Title>{currentGame?.name}</Dialog.Title></div><Dialog.Close asChild><button className={styles.iconButton} aria-label="Close editor"><X size={19} aria-hidden="true" /></button></Dialog.Close></div><Dialog.Description className={styles.dialogDescription}>Edit this game&apos;s self-reported progress.</Dialog.Description><form onSubmit={saveModal}>
      {currentGame && <><div className={styles.gameDialogArt}><Image src={currentGame.id === "valorant" ? "/assets/profile-design/jett.webp" : currentGame.art} alt="" width={460} height={160} unoptimized /></div><div className={styles.linkOptions}><span>Account linking</span><div><button type="button" onClick={() => setSyncNote("Steam sync is not configured. Availability must be verified for this game. Use manual values for now.")}><SteamLogoIcon size={17} /> Steam</button><button type="button" onClick={() => setSyncNote("Epic sync is not configured. Availability must be verified for this game. Use manual values for now.")}>Epic</button><button type="button" onClick={() => setSyncNote("Xbox sync is not configured. Availability must be verified for this game. Use manual values for now.")}><XboxLogoIcon size={17} /> Xbox</button></div><p>{syncNote || "Account sync is not connected."}</p></div><div className={styles.manualLabel}><PencilSimple size={14} aria-hidden="true" /> Manual / self-reported</div><label className={styles.fieldLabel} htmlFor="game-status">Game status</label><ProfileSelect id="game-status" label="Game status" value={gameDraft.status} onChange={value => setGameDraft({ ...gameDraft, status: value as GameProgress["status"] })} options={stringOptions(["Playing", "Played", "Want to play"])} />{currentGame.ranked && <><label className={styles.fieldLabel} htmlFor="overview-game-rank">Rank</label><ProfileSelect id="overview-game-rank" label="Rank" value={gameRankDraft} onChange={setGameRankDraft} options={stringOptions(gameRanks(currentGame).map(rank => rank.name))} /></>}{!currentGame.ranked && <><label className={styles.sliderLabel} htmlFor="game-completion"><span>Completion</span><output>{gameDraft.completion}%</output></label><input id="game-completion" type="range" min="0" max="100" value={gameDraft.completion} onChange={e => setGameDraft({ ...gameDraft, completion: boundedPercent(Number(e.target.value)) })} /><div className={styles.rangeEnds}><span>0%</span><span>100%</span></div></>}<label className={styles.sliderLabel} htmlFor="game-playtime"><span>Playtime</span><output>{gameDraft.playtime ? `${gameDraft.playtime} hours` : "Not set"}</output></label><input id="game-playtime" type="range" min="0" max={Math.max(1000, Number.parseFloat(gameDraft.playtime || "0"))} step="1" value={gameDraft.playtime ? Number.parseFloat(gameDraft.playtime) : 0} aria-valuetext={gameDraft.playtime ? `${gameDraft.playtime} hours` : "Not set; moving the slider selects a range"} onChange={e => setGameDraft({ ...gameDraft, playtime: `${Number(e.target.value)}` })} /><div className={styles.bucketLabels}><span>0 h</span><span>1000+ h</span></div><button type="button" className={styles.textButton} onClick={() => setGameDraft({ ...gameDraft, playtime: null })}>Clear playtime</button><p className={styles.fieldHint}>Manual playtime. No provider measurement.</p></>}
      <button disabled={!currentGame || (JSON.stringify(gameDraft) === JSON.stringify(progress[currentGame.id]) && gameRankDraft === (gameLibrary.find(record => record.gameId === currentGame.id)?.rank || "Unranked"))} type="submit" className={styles.darkButton}>Save changes <Check size={15} aria-hidden="true" /></button>
    </form></ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </ProfileWorkspace>;
}







