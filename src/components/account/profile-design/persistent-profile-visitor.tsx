"use client";
import {gameLibraryGroup} from "./profile-game-stat-kind";
import {mobileGames} from "@/lib/member-profile/mobile-games.mjs";
import { musicURL } from "../../../lib/member-profile/music.mjs";

import { MemberAvatar } from "@/components/accounts/member-avatar";
import { Chewy, Style_Script } from "next/font/google";
import { useState, useEffect, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Heart, Check, ShareNetwork, UserPlus, UserCircleMinus, ArrowClockwise, X } from "@phosphor-icons/react";
import { ProfileDownload } from "./profile-download";
import { ProfileReport } from "./profile-report";
import { ProfileSearch } from "./profile-search";
import { ProfileText } from "@/components/ui/profile-text";
import { SiteHeader } from "@/components/site-header";
import { profileFetch, ProfileClientError } from "@/lib/member-profile/client";
import { ProfileGlassOverview } from "./profile-glass-overview";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileHeartButton } from "./profile-heart-button";
import { ProfileLibraryGameCard } from "./profile-game-widgets";
import { ProfileSelect, stringOptions } from "./profile-form-controls";
import { gameCategories } from "@/lib/member-profile/game-catalog.mjs";
import gameStyles from "./profile-my-games.module.css";
import { ProfileGameCollections, profileCollectionConnections } from "./profile-game-collections";
import { profileToast } from "./profile-toast";
import { profileCharacters, defaultProfileTheme } from "./profile-editor-model";
import { profileGameCatalog, type LibraryRecord } from "./profile-games-model";
import type { ProfilePreview } from "./profile-safe-preview";
import base from "./owner-dashboard.module.css";
import styles from "./profile-visitor.module.css";

const gamingHeadingFont = Style_Script({ preload: false, subsets: ["latin"], weight: "400", display: "swap", variable: "--font-gaming-heading" });

const gamingQuoteFont = Chewy({ preload: false, subsets: ["latin"], weight: "400", display: "swap", variable: "--font-gaming-quote" });

type Relationship = { state: "signed-out" | "none" | "outgoing" | "incoming" | "friends" | "self" };
type Action = "send" | "cancel" | "accept" | "decline";
export function PersistentProfileVisitor({ value:initialValue, relationship, fontClass }: { value: ProfilePreview; relationship: Relationship | null; fontClass: string }) {
  const router = useRouter();
  const [value,setValue]=useState(initialValue);
  const [serverValue,setServerValue]=useState(initialValue);
  // Apply fresh server props before committing a frame (e.g. router.refresh).
  if(serverValue!==initialValue){setServerValue(initialValue);setValue(initialValue);}
  useEffect(()=>{
    let controller:AbortController|null=null;
    let timer:ReturnType<typeof setTimeout>|undefined;
    let lastRefresh=Date.now();
    const refresh=()=>{
      controller?.abort();
      const current=new AbortController();controller=current;
      void profileFetch<ProfilePreview>(`/public/${initialValue.username}`,"GET",undefined,undefined,current.signal)
        .then(next=>{if(!current.signal.aborted){lastRefresh=Date.now();setValue(next);}}).catch(()=>{});
    };
    const changed=()=>{clearTimeout(timer);timer=setTimeout(refresh,80);};
    const focused=()=>{if(Date.now()-lastRefresh>=30000)changed();};
    // The server already supplied the profile. Only optional provider counts/names
    // need enrichment; they must not repeat the full library/progress read on mount.
    if(initialValue.connections.some(link=>link.verified&&["youtube","twitch","steam"].includes(link.provider))){
      const current=new AbortController();controller=current;
      void profileFetch<Pick<ProfilePreview,"connections">>(`/public/${initialValue.username}/connections`,"GET",undefined,undefined,current.signal)
        .then(next=>{if(!current.signal.aborted)setValue(previous=>({...previous,connections:next.connections}));}).catch(()=>{});
    }
    window.addEventListener("focus",focused);
    window.addEventListener("infirals:profile-updated",changed);
    const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("infirals:profile-updated"):null;
    if(channel)channel.onmessage=changed;
    return()=>{clearTimeout(timer);controller?.abort();window.removeEventListener("focus",focused);window.removeEventListener("infirals:profile-updated",changed);channel?.close();};
  },[initialValue.username,initialValue.connections]);
  const [friend, setFriend] = useState(relationship);
  useEffect(()=>{
    if(relationship)return;
    const controller=new AbortController();
    let running=false;
    const load=async()=>{
      if(running||controller.signal.aborted)return;running=true;
      try{const next=await profileFetch<Relationship>(`/public/${value.username}/relationship`,"GET",undefined,undefined,controller.signal);if(!controller.signal.aborted){setFriend(next);}}
      catch{/* Background relationship checks stay silent; explicit actions report their own failures. */}
      finally{running=false;}
    };
    void load();window.addEventListener("focus",load);
    return()=>{controller.abort();window.removeEventListener("focus",load);};
  },[relationship,value.username]);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ action: Action; requestKey: string } | null>(null);
  const [fallback, setFallback] = useState("");
  const connections = (gaming: boolean) => Object.fromEntries(value.connections.filter(link => ["riot", "steam", "epic", "xbox", "playstation"].includes(link.provider) === gaming).map(link => [link.provider, { username: link.label, displayName: link.displayName, url: link.url, verified: link.verified, ...(link.countSource ? { countSource: link.countSource } : {}), ...(link.count !== undefined ? { count: link.count } : {}), ...(link.subscriberCountHidden !== undefined ? { subscriberCountHidden: link.subscriberCountHidden } : {}), ...(link.statisticsUpdatedAt ? { statisticsUpdatedAt: link.statisticsUpdatedAt } : {}) }]));
  const connectionRows = Math.ceil(Object.keys(profileCollectionConnections(connections(true), connections(false))).length / 2);
  const theme = { "--profile-theme-start": value.appearance.start, "--profile-theme-end": value.appearance.end, "--profile-text-color": value.appearance.mode === "dark" ? "#fff9e8" : defaultProfileTheme.text, "--visitor-collections-height": `${Math.max(220, connectionRows * 68 + Math.max(0, connectionRows - 1) * 12 + 58)}px` } as CSSProperties;
  // Both sources are explicitly sanitized public projections, never owner DTOs.
  const records: LibraryRecord[] = value.favourites.map(record => {
    const catalog = [...profileGameCatalog,...mobileGames].find(game => game.id === record.gameId);
    const fallback = catalog ? { ...catalog, name: record.title, category: record.category } : { id: record.gameId, name: record.title, category: record.category, genre: "", description: "", art: "", icon: "/assets/brand/infirals-icon.png", ranked: Boolean(record.rank), rankSystem: "", provider: "", storeUrl: "", isFree: false };
    const game={...fallback,icon:record.icon??fallback.icon,art:record.art??fallback.art,rankSystem:record.rankSystem??fallback.rankSystem,libraryGroup:record.libraryGroup,platformOverride:record.platformOverride,mobile:record.mobile??fallback.mobile,categories:record.categories??fallback.categories};
    return { gameId: record.gameId, game, hours: record.hours, completion: record.completion, rank: record.rank, mode: "manual", username: "", provider: catalog?.provider ?? "", status: "Playing" };
  });
  const statisticsRecords: LibraryRecord[] = (value.gameActivities.records ?? []).map(record => {
    const catalog = [...profileGameCatalog,...mobileGames].find(game => game.id === record.gameId);
    return { gameId: record.gameId, favorite: record.favorite === true, game: { ...catalog, id: record.gameId, name: record.title, category: record.category, genre: "", description: "", art: record.art ?? catalog?.art ?? "", icon: record.icon ?? catalog?.icon ?? "/assets/brand/infirals-icon.png", ranked: catalog?.ranked ?? false, rankSystem: record.rankSystem ?? catalog?.rankSystem ?? "", libraryGroup:record.libraryGroup,platformOverride:record.platformOverride,mobile:record.mobile??catalog?.mobile,categories:record.categories??catalog?.categories, provider: "", storeUrl: "", isFree: false }, hours: record.hours, completion: record.completion, rank: record.rank??"", mode: "manual", username: "", provider: "", status: "Playing" };
  });
  async function mutate(action: Action) {
    if (busy) return;
    if (friend?.state === "signed-out") { router.push(`/auth?returnTo=${encodeURIComponent(`/u/${value.username}`)}`); return; }
    const operation = pending ?? { action, requestKey: crypto.randomUUID() };
    setBusy(true);
    try {
      setFriend(await profileFetch<Relationship>(`/public/${value.username}/friend`, "POST", operation));
      setPending(null); profileToast.success("Friend status updated.");
    } catch (error) {
      const code = error instanceof ProfileClientError ? error.code : "UNKNOWN_OUTCOME";
      setPending(code === "UNKNOWN_OUTCOME" ? operation : null);
      profileToast.error(code === "UNKNOWN_OUTCOME" ? "The response was interrupted. Retry the same action to confirm its result." : code === "REVISION_CONFLICT" ? "Friend status changed. Reload before trying again." : "Friend action could not be confirmed. Reload or try again.");
    } finally { setBusy(false); }
  }
  async function share() {
    const url = `${window.location.origin}/u/${value.username}`;
    try { await navigator.clipboard.writeText(url); setFallback(""); profileToast.success("Profile link copied."); }
    catch { setFallback(url); profileToast.error("Could not copy the profile link. Copy it from the field below."); }
  }
  return <div className={`${base.page} ${styles.page} ${fontClass}`} data-profile-theme={value.appearance.mode} style={theme} data-product-visitor>
    <SiteHeader profilePreview />
    <main id="main" className={styles.content}>
      <div className={styles.initialViewport}>
      <header className={styles.identity}><ProfileGlassCard className={styles.identityCard}><MemberAvatar className={styles.initialsAvatar} username={value.username} avatar={value.avatarURL} alt={`${value.displayName} profile photo`} /><div className={styles.identityName}><h1><ProfileText>{value.displayName}</ProfileText></h1><div className={styles.identityMeta}><span className={styles.identityTag}>@{value.username}</span>{value.pronouns && value.pronouns !== "none" && <span className={styles.identityPronouns}>{value.pronouns}</span>}</div></div><ProfileHeartButton key={value.username} username={value.username} /></ProfileGlassCard><ProfileSearch /><div className={styles.actions}>
        {pending ? <button disabled={busy} onClick={() => mutate(pending.action)}>Retry friend action</button> : <>
          {(friend?.state === "signed-out" || friend?.state === "none") && <button disabled={busy} onClick={() => mutate("send")}><UserPlus size={16} aria-hidden="true" />Add friend</button>}
          {friend?.state === "outgoing" && <button disabled={busy} onClick={() => mutate("cancel")}><X size={16} aria-hidden="true" />Cancel request</button>}
          {friend?.state === "incoming" && <><button disabled={busy} onClick={() => mutate("accept")}><Check size={16} aria-hidden="true" />Accept</button><button disabled={busy} onClick={() => mutate("decline")}><X size={16} aria-hidden="true" />Decline</button></>}
        </>}
        <button onClick={share}><ShareNetwork size={16} aria-hidden="true" />Share profile</button>
        <ProfileDownload value={value} />
        <ProfileReport username={value.username} mode={value.appearance.mode} fontClass={fontClass} />
      </div></header>
      {fallback && <label className={styles.status}>Profile link <input aria-label="Profile link" value={fallback} readOnly onFocus={event => event.target.select()} /></label>}
      <div className={styles.overview}><ProfileGlassOverview progress={value.progress} quote={value.bio} displayName={value.displayName} completedWebsiteTasks={[]} records={statisticsRecords} character={value.characterURL ? { id: "custom", name: "Custom", category: "Custom", src: value.characterURL } : profileCharacters.find(item => item.id === value.character?.galleryId) ?? { id: "none", name: "No character", category: "Others", src: null }} socialConnections={connections(false)} spotify={musicURL(value.spotify)} visitor active onAdd={() => {}} />
        <ProfileGameCollections displayName={value.displayName} socialConnections={connections(false)} connections={connections(true)} selectedIds={value.favourites.map(game => game.gameId)} records={records} visitor onConnectionsChange={() => {}} onEditGame={() => {}} onAdd={() => {}} />
      </div>
      </div>
      <section className={`${styles.gamingInterlude} ${gamingHeadingFont.variable} ${gamingQuoteFont.variable}`} aria-labelledby="visitor-gaming-heading">
        <h2 id="visitor-gaming-heading" className={gamingHeadingFont.className}>Every game has a story.</h2>
        <blockquote>Some worlds we <span className="marker-keyword" data-marker-kind="underline" data-marker-color="green">explore.</span> Some rounds we <span className="marker-keyword" data-marker-kind="underline" data-marker-color="yellow">fight for.</span> Every game leaves a little of its <span className="marker-keyword" data-marker-kind="underline" data-marker-color="green">story with us.</span></blockquote>
      </section>
        <section className={styles.gamesSection} aria-label="My games">
          <div className={styles.libraryStage}>
            <div className={`${styles.libraryPanel} ${gameStyles.workspace}`} data-game-layout="split">
              <VisitorGameGroup group="story" title="Variety games" records={statisticsRecords} favoriteIds={value.favourites.map(game=>game.gameId)} available={value.gameActivities.available} />
            </div>
          </div>
          <div className={styles.musicStage}>
            <div className={`${styles.fpsPanel} ${gameStyles.workspace}`} data-game-layout="split">
              <VisitorGameGroup group="fps" title="FPS & shooters" records={statisticsRecords} favoriteIds={value.favourites.map(game=>game.gameId)} available={value.gameActivities.available} />
            </div>
          </div>
        </section>
    </main>
  </div>;
}

function VisitorGameGroup({ group, title, records, available, favoriteIds }: { favoriteIds:string[]; group: "story" | "fps"; title: string; records: LibraryRecord[]; available: boolean }) {
  const [page, setPage] = useState(0);
  const [favorites, setFavorites] = useState(false);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("playtime");
  const groupRecords = records.filter(record => record.game && gameLibraryGroup(record.game) === group);
  const categories = [...new Set(groupRecords.flatMap(record => gameCategories(record.game!)))].sort();
  const items = groupRecords.filter(record => (!favorites || record.favorite) && (category === "all" || gameCategories(record.game!).includes(category))).sort((a, b) => sort === "name" ? a.game!.name.localeCompare(b.game!.name) : sort === "completion" ? (b.completion ?? -1) - (a.completion ?? -1) : sort === "playtime" ? (b.hours ?? -1) - (a.hours ?? -1) : 0);
  const pageSize = group === "fps" ? 5 : 15;
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  const maxHours = Math.max(1, ...records.map(record => record.hours ?? 0));
  return <ProfileGlassCard className={gameStyles.gameGroup} data-game-group={group} aria-label={title}>
    <header className={gameStyles.groupHeader}><h2 className={gameStyles.groupHeading}>{title}</h2>
      <div className={gameStyles.groupFilters}>
        <button type="button" className={gameStyles.groupFavoriteFilter} aria-pressed={favorites} onClick={() => { setFavorites(!favorites); setPage(0); }}><Heart size={13} weight={favorites ? "fill" : "regular"} aria-hidden="true" />Favorites</button>
        <ProfileSelect label={"Filter " + title.toLowerCase() + " by category"} value={category} onChange={value => { setCategory(value); setPage(0); }} options={[{ value: "all", label: "All categories" }, ...stringOptions(categories)]} />
        <ProfileSelect label={"Sort " + title.toLowerCase()} value={sort} onChange={value => { setSort(value); setPage(0); }} options={[{ value: "added", label: "Default order" }, { value: "name", label: "A to Z" }, { value: "playtime", label: "Playtime" }, ...(group === "story" ? [{ value: "completion", label: "Completion" }] : [])]} />
      </div>
    </header>
    <div className={gameStyles.libraryGrid}>
      {items.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(record => <ProfileLibraryGameCard key={record.gameId} record={record} maxHours={maxHours} position={favoriteIds.includes(record.gameId)?favoriteIds.indexOf(record.gameId)+1:undefined} visitor />)}
      {!items.length && <p className={gameStyles.emptyGroup}>{available ? groupRecords.length ? "No games match these filters." : "No " + title.toLowerCase() + " added yet." : "Game library is currently unavailable."}</p>}
    </div>
    <footer className={gameStyles.pagination}><span aria-live="polite">{currentPage + 1} / {pages}</span><div>
      <button type="button" aria-label={"Previous " + title.toLowerCase() + " page"} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button>
      <button type="button" aria-label={"Next " + title.toLowerCase() + " page"} disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button>
    </div></footer>
  </ProfileGlassCard>;
}

export function VisitorUnavailable({ fontClass, service = false }: { fontClass: string; service?: boolean }) {
  const theme = { "--profile-theme-start": defaultProfileTheme.start, "--profile-theme-end": defaultProfileTheme.end, "--profile-text-color": defaultProfileTheme.text } as CSSProperties;
  return <div className={`${base.page} ${styles.page} ${fontClass}`} data-profile-theme="light" style={theme}><SiteHeader profilePreview /><main id="main" className={`${styles.content} ${styles.unavailableContent}`}><section className={styles.unavailable} aria-labelledby="unavailable-heading">
    <div className={styles.unavailableIcon}><UserCircleMinus size={30} weight="light" aria-hidden="true" /></div>
    <h1 id="unavailable-heading">{service ? "Profiles are unavailable" : "Profile unavailable"}</h1>
    <p>{service ? "We couldn’t load this profile. Please try again." : "This profile cannot be viewed right now."}</p>
    <a className={styles.retryProfile} href=""><ArrowClockwise size={15} aria-hidden="true" />Try again</a>
    <div className={styles.discovery}><h2>Find another profile</h2><ProfileSearch expanded /></div>
  </section></main></div>;
}

