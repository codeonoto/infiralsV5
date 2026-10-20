"use client";
import {gameEntryReviewKey,nextUnreviewedGame} from "@/lib/member-profile/game-batch-review.mjs";
import {recordUsesRank} from "@/lib/member-profile/game-rank-system.mjs";
import {ProfileSaveStatus} from "./profile-save-status";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { ProfileRankBadge } from "./profile-rank-badge";

import { useProfileRuntime } from "./profile-runtime";
import { profileFetch, ProfileClientError } from "@/lib/member-profile/client";
import {isMobileGame, mobileGames} from "@/lib/member-profile/mobile-games.mjs";
import discoveryCatalog from "@/content/profile-discovery-catalog.json";
import {gameAccountProvider} from "@/lib/member-profile/game-provider.mjs";
import { expandGameSearch } from "@/lib/member-profile/game-discovery.mjs";
import {needsCategoryCheck} from "@/lib/member-profile/game-categories.mjs";
import { gameCategories, gameNameKey, hasLibraryGame } from "@/lib/member-profile/game-catalog.mjs";
import { ProfileGameCategories } from "./profile-game-categories";
import { gameLibraryGroup, minecraftPriority, usesGameRank } from "./profile-game-stat-kind";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {ProfileGameImage} from "./profile-game-image";
import { ProfileGamePicker, type GameCatalogTab } from "./profile-game-picker";
import { ProfileSteamImport } from "./profile-steam-import";
import pickerStyles from "./profile-game-picker.module.css";
import { Dialog } from "radix-ui";
import { ArrowLeft, ArrowRight, ArrowClockwise, Check, Heart, PencilSimple, Plus, X } from "@phosphor-icons/react";
import { SteamLogoIcon, EpicGamesLogoIcon, XboxLogoIcon, PlaystationLogoIcon } from "@/components/brand-icons";
import { ProfileSelect, stringOptions } from "./profile-form-controls";
import { ProfileEmptyContent } from "./profile-panel-states";
import { CategoryRadar, ProfileLibraryGameCard, ProfileSuggestedGameCard, ProfileStoryStats } from "./profile-game-widgets";
import { profileToast } from "./profile-toast";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { gameRanks, libraryGame, profileGameCatalog, rankScore, suggestedGames, type LibraryGame, type LibraryRecord } from "./profile-games-model";
import type { ProfileConnectionMap } from "./profile-editor-model";
import ownerStyles from "./profile-owner-panels.module.css";
import styles from "./profile-my-games.module.css";

const mobileSnapshot = {games: mobileGames as LibraryGame[], hasMore:false};

type GameGroupId = "story" | "fps";
type GroupFilters = { favorites: boolean; category: string; sort: string };
function matchesGroup(game: LibraryGame, group: GameGroupId) { return gameLibraryGroup(game) === group; }
function ProgressSlider({ id, value, max, onChange }: { id: string; value: number; max: number; onChange: (value: number) => void }) {
  return <div className={styles.thinkingSlider} data-milestone={id === "library-hours" ? value >= 1000 : value === 100} style={{ "--slider-fill": value / max * 100 + "%" } as CSSProperties}><input id={id} aria-label={id === "library-hours" ? "Playtime" : "Completion"} type="range" min="0" max={max} step="1" value={value} onChange={event => onChange(Number(event.target.value))} /><div className={styles.sliderTicks} aria-hidden="true">{[0, 1, 2, 3, 4].map(tick => <span key={tick} />)}</div></div>;
}
const accountShortcuts = [
  { id: "steam", name: "Steam", Icon: SteamLogoIcon },
  { id: "epic", name: "Epic Games", Icon: EpicGamesLogoIcon },
  { id: "xbox", name: "Xbox", Icon: XboxLogoIcon },
  { id: "playstation", name: "PlayStation", Icon: PlaystationLogoIcon },
];

export function ProfileMyGames({ records: savedRecords, onRecordsChange, connections, displayName, selectedIds = [] }: { records: LibraryRecord[]; onRecordsChange: (records: LibraryRecord[]) => void; connections: ProfileConnectionMap; displayName: string; selectedIds?: string[] }) {
  const runtime = useProfileRuntime();
  const searchOwnerKey = runtime?.ownerKey;
  const workspaceRef = useRef<HTMLElement>(null);
  const editorTrigger = useRef<HTMLElement | null>(null);
  const categoryChecks=useRef(new Set<string>());
  const [checkedCategories,setCheckedCategories]=useState<Record<string,LibraryGame>>({});
  const categoryIds=savedRecords.filter(record=>{const game=libraryGame(record);return game&&needsCategoryCheck(game);}).map(record=>record.gameId).join('|');
  useEffect(()=>{
    if(!searchOwnerKey||!categoryIds)return;
    const controller=new AbortController();
    const ids=categoryIds.split('|').filter(id=>!categoryChecks.current.has(`${searchOwnerKey}:${id}`));
    void (async()=>{
      for(let index=0;index<ids.length&&!controller.signal.aborted;index+=8){
        const gameIds=ids.slice(index,index+8);gameIds.forEach(id=>categoryChecks.current.add(`${searchOwnerKey}:${id}`));
        try{
          const result=await profileFetch<{games:LibraryGame[]}>('/game-categories','POST',{gameIds},searchOwnerKey,controller.signal);
          if(!controller.signal.aborted)setCheckedCategories(previous=>({...previous,...Object.fromEntries(result.games.map(game=>[game.id,game]))}));
        }catch{if(controller.signal.aborted)gameIds.forEach(id=>categoryChecks.current.delete(`${searchOwnerKey}:${id}`));}
      }
    })();return()=>controller.abort();
  },[categoryIds,searchOwnerKey]);
  const records=savedRecords.map(record=>checkedCategories[record.gameId]?{...record,game:checkedCategories[record.gameId]}:record);
  useEffect(() => {
    const workspace = workspaceRef.current;
    const card = workspace?.querySelector<HTMLElement>("[data-library-game-card]");
    if (!workspace || !card) return;
    const observer = new ResizeObserver(entries => {
      const height = entries[0]?.borderBoxSize[0]?.blockSize ?? card.offsetHeight;
      if (height > 0) workspace.style.setProperty("--library-game-card-height", `${height}px`);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, [records.length]);
  const [groupPages, setGroupPages] = useState({ story: 0, fps: 0 });
  const [filters, setFilters] = useState<Record<GameGroupId, GroupFilters>>({ story: { favorites: false, category: "all", sort: "playtime" }, fps: { favorites: false, category: "all", sort: "playtime" } });
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [browseCollection, setBrowseCollection] = useState("all");
  const [catalogTab,setCatalogTab]=useState<GameCatalogTab>("games");
  const [browsePage,setBrowsePage] = useState(1);
  const [hasMore,setHasMore] = useState(false);
  const [steamOpen, setSteamOpen] = useState(false);
  const [refreshingSteam, setRefreshingSteam] = useState(false);
  const [savingSteam,setSavingSteam] = useState(false);
  const [steamPreview,setSteamPreview] = useState(false);
  const steamSaveKey=useRef<string|null>(null);
  const steamPreviewRequest=useRef(0);
  const [picked, setPicked] = useState<LibraryGame | null>(null);
  const [draft, setDraft] = useState<LibraryRecord | null>(null);
  const [gamertags, setGamertags] = useState<Record<string, boolean>>({});
  const [reviewedGames,setReviewedGames] = useState<Record<string,string>>({});
  const [batch, setBatch] = useState<LibraryRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [remoteResults, setRemoteResults] = useState<LibraryGame[]>([]);
  const seeded = !query.trim() && browsePage === 1 ? (browseCollection === "mobile" ? mobileSnapshot : (discoveryCatalog.snapshots as unknown as Record<string,{games:LibraryGame[];hasMore:boolean}>)[browseCollection]) : undefined;
  const [searchState, setSearchState] = useState("");
  useEffect(() => {
    if (!open || picked || (seeded && !query.trim() && browsePage === 1)) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if(!seeded)setSearchState("Searching games…");
      try {
        let data: { games: LibraryGame[]; error?: string; hasMore?:boolean };
        if (searchOwnerKey) data = await profileFetch("/game-search", "POST", { query: query.trim(), collection:browseCollection, page:browsePage }, searchOwnerKey, controller.signal);
        else {
          const response = await fetch("/dev/profile-design/game-search?q=" + encodeURIComponent(query.trim()) + "&collection=" + encodeURIComponent(browseCollection) + "&page=" + browsePage, { signal: controller.signal });
          data = await response.json();
          if (!response.ok) throw new Error(data.error);
        }
        if (controller.signal.aborted) return;
        setRemoteResults(previous=>browsePage===1?data.games:[...previous,...data.games.filter(game=>!previous.some(item=>item.id===game.id))]); setHasMore(Boolean(data.hasMore)); setSearchState(data.games.length ? "" : "No matching games found.");
        const missing=data.games.filter(game=>!game.icon||game.icon.includes('game-placeholder'));
        for(let index=0;index<missing.length&&!controller.signal.aborted;index+=8){
          try{
            const gameIds=missing.slice(index,index+8).map(game=>game.id);
            let artwork:{games:{id:string;icon:string}[]};
            if(searchOwnerKey)artwork=await profileFetch('/game-artwork','POST',{gameIds},searchOwnerKey,controller.signal);
            else{const response=await fetch('/dev/profile-design/game-artwork',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gameIds}),signal:controller.signal});if(!response.ok)continue;artwork=await response.json();}
            if(controller.signal.aborted)return;
            setRemoteResults(previous=>previous.map(game=>{const icon=artwork.games.find(item=>item.id===game.id)?.icon;return icon?{...game,icon}:game;}));
          }catch{/* Keep related cover artwork when the icon provider is unavailable. */}
        }
      } catch { if (!controller.signal.aborted) { setHasMore(false); setSearchState("Game search is unavailable. Try again."); } }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [open, picked, query, searchOwnerKey, browseCollection, browsePage, seeded]);
  const maxHours = Math.max(1, ...records.map(record => record.hours ?? 0));
  const gameGroups = ([{ id: "story", title: "Variety Games", pageSize: 10 }, { id: "fps", title: "FPS & Shooters", pageSize: 5 }] as const).map(group => {
    const groupRecords = records.filter(record => { const game = libraryGame(record); return game && matchesGroup(game, group.id); });
    const filter = filters[group.id];
    const availableCategories = [...new Set(groupRecords.flatMap(record => gameCategories(libraryGame(record)!)))].sort();
    const items = groupRecords.filter(record => (!filter.favorites || record.favorite) && (filter.category === "all" || gameCategories(libraryGame(record)!).includes(filter.category))).sort((a, b) => filter.sort === "name" ? libraryGame(a)!.name.localeCompare(libraryGame(b)!.name) : filter.sort === "playtime" ? (b.hours ?? -1) - (a.hours ?? -1) : filter.sort === "completion" ? (b.completion ?? -1) - (a.completion ?? -1) : filter.sort === "rank" ? rankScore(libraryGame(b)!, b.rank) - rankScore(libraryGame(a)!, a.rank) : 0).sort((a, b) => minecraftPriority(libraryGame(a)!) - minecraftPriority(libraryGame(b)!));
    const pages = Math.max(1, Math.ceil(items.length / group.pageSize));
    return { ...group, filter, availableCategories, items, pages, page: Math.min(groupPages[group.id], pages - 1) };
  });
  function updateFilters(group: GameGroupId, patch: Partial<GroupFilters>) {
    setFilters(value => ({ ...value, [group]: { ...value[group], ...patch } }));
    setGroupPages(value => ({ ...value, [group]: 0 }));
  }
  const recommendations = suggestedGames(records).filter(game => !runtime || runtime.gameIds.includes(game.id));
  const suggestionPages = Math.max(1, recommendations.length);
  const suggestionPage = suggestionIndex % suggestionPages;
  const visibleSuggestions = recommendations.length ? [recommendations[suggestionPage]] : [];
  const localResults = profileGameCatalog.filter(game => (!runtime || runtime.gameIds.includes(game.id))).filter(game => gameNameKey(`${game.name} ${game.genre}`).includes(gameNameKey(expandGameSearch(query))));
  const remote = remoteResults.length ? remoteResults : seeded?.games ?? [];
  const results = [...remote, ...(query.trim() ? localResults.filter(local => browseCollection === "all" && !remote.some(game => game.id === local.id || gameNameKey(game.name) === gameNameKey(local.name))) : [])];
  async function syncSteamLibrary() {
    if(!runtime?.importSteam||refreshingSteam)return;
    setRefreshingSteam(true);
    try {await runtime.importSteam([],crypto.randomUUID(),true);}
    catch(error){if(error instanceof ProfileClientError&&error.code==='SAVE_GAMES_FIRST')profileToast.error(error.message);}
    finally{setRefreshingSteam(false);}
  }
  async function refreshSteam() {
    const appid = /\/app\/(\d+)(?:\/|$)/.exec(picked?.storeUrl ?? "")?.[1];
    if (!appid || !runtime?.importSteam || refreshingSteam) return;
    setRefreshingSteam(true);
    const request=++steamPreviewRequest.current;
    try {
      const result=await profileFetch<{games:{hours:number;completion:number|null;unlocked:number|null;total:number|null;completionStatus:LibraryRecord["completionStatus"]}[]}>("/steam-import/preview","POST",{appids:[Number(appid)]},runtime.ownerKey);
      if(request!==steamPreviewRequest.current)return;
      const stats=result.games[0];if(!stats)throw new Error("Steam statistics are unavailable.");
      setDraft(current=>current?{...current,mode:"linked",source:"steam",steamImportAvailable:true,hours:Math.max(current.hours??0,stats.hours),completion:current.completion===null?stats.completion:Math.max(current.completion,stats.completion??0),rank:current.rank,achievementsUnlocked:stats.unlocked,achievementsTotal:stats.total,completionStatus:stats.completionStatus}:current);
      setSteamPreview(true);steamSaveKey.current=null;
    }
    catch(error) { profileToast.error(error instanceof Error?error.message:"Could not load Steam statistics."); }
    finally { setRefreshingSteam(false); }
  }
  function toggleFavorite(record: LibraryRecord) { onRecordsChange(records.map(item => item.gameId === record.gameId ? { ...item, favorite: !item.favorite } : item)); }
  function addGame() { setReviewedGames({}); setGamertags({}); setBatch([]); setCatalogTab("games"); setSteamPreview(false);steamSaveKey.current=null; editorTrigger.current = document.activeElement as HTMLElement; setPicked(null); setDraft(null); setEditingId(null); setQuery(""); setBrowseCollection("all"); setBrowsePage(1); setHasMore(false); setRemoteResults([]); setSearchState(""); setOpen(true); }
  function newDraft(game: LibraryGame): LibraryRecord { return { gameId: game.id, game, libraryGroup: gameLibraryGroup(game), platform: isMobileGame(game) ? "mobile" : "pc", username: "", mode: "manual", provider: game.provider, hours: 0, completion: usesGameRank(game) ? null : 0, rank: usesGameRank(game) ? "Unranked" : "", status: "Playing" }; }
  function toggleBatch(game: LibraryGame) {
    setReviewedGames(current=>{const next={...current};delete next[game.id];return next;});
    setBatch(current => current.some(record=>record.gameId===game.id) ? current.filter(record=>record.gameId!==game.id) : current.length < 10 ? [...current,newDraft(game)] : current);
  }
  function openBatchRecord(record: LibraryRecord) {
    if (draft) setBatch(current=>current.map(item=>item.gameId===draft.gameId?draft:item));
    setPicked(libraryGame(record)!); setDraft(record);
  }
  function batchRecords() { return batch.map(record=>record.gameId===draft?.gameId?draft:record); }
  function edit(record: LibraryRecord) { setReviewedGames({}); setGamertags({[record.gameId]:Boolean(record.username)}); setBatch([]); setSteamPreview(false);steamSaveKey.current=null;editorTrigger.current = document.activeElement as HTMLElement; setPicked(libraryGame(record)!); setDraft({ ...record }); setEditingId(record.gameId); setOpen(true); }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!draft || !picked || savingSteam || refreshingSteam || (!steamPreview && editingId && JSON.stringify(draft) === JSON.stringify(records.find(record => record.gameId === editingId)))) return;
    if(batch.length){
      const next=nextUnreviewedGame(batchRecords(),draft.gameId,reviewedGames);
      setReviewedGames(current=>({...current,[draft.gameId]:gameEntryReviewKey(draft)}));
      if(next){openBatchRecord(next);return;}
    }
    if(draft.mode==="linked"&&steamPreview&&runtime?.importSteam) {
      const appid=/\/app\/(\d+)(?:\/|$)/.exec(picked.storeUrl)?.[1];if(!appid)return;
      steamSaveKey.current??=crypto.randomUUID();setSavingSteam(true);
      try {await runtime.importSteam([Number(appid)],steamSaveKey.current);setOpen(false);}
      catch(error){if(error instanceof ProfileClientError&&error.code==="SAVE_GAMES_FIRST")profileToast.error(error.message);}
      finally{setSavingSteam(false);}
      return;
    }
    const added = draft.mode === "linked" ? (draft.source === "steam" ? { ...draft } : { ...draft, hours: null, completion: null, rank: "", username: connections[draft.provider]?.username || draft.username }) : { ...draft, steamImportAvailable: draft.steamImportAvailable || draft.source === "steam", source: undefined, importedAt: undefined, username: draft.username.trim(), hours: Math.max(0, draft.hours ?? 0), rank: draft.rank ? draft.rank.trim() || "Unranked" : "", completion: draft.rank ? null : Math.max(0, Math.min(100, draft.completion ?? 0)) };
    if (!editingId) {
      const target: GameGroupId = draft.libraryGroup ?? gameLibraryGroup(picked);
      setFilters(value => ({ ...value, [target]: { favorites: false, category: "all", sort: "playtime" } }));
      setGroupPages(value => ({ ...value, [target]: 0 }));
    }
    const additions = batch.length ? batchRecords().map(record=>({...record, mode:"manual" as const, source:undefined, importedAt:undefined, username:record.username.trim(), hours:Math.max(0,record.hours??0), rank:record.rank.trim(), completion:record.rank?null:Math.max(0,Math.min(100,record.completion??0))})) : [added];
    if(batch.length){setFilters({story:{favorites:false,category:"all",sort:"playtime"},fps:{favorites:false,category:"all",sort:"playtime"}});setGroupPages({story:0,fps:0});}
    onRecordsChange(editingId ? records.map(record => record.gameId === editingId ? added : record) : [...records, ...additions]); setBatch([]); setOpen(false);setPicked(null);setDraft(null); if (!runtime) profileToast.success(editingId ? "Game updated in your local library." : "Game added to your local library.");
  }
  const nextBatchGame = draft ? nextUnreviewedGame(batchRecords(),draft.gameId,reviewedGames) : null;
  return <section ref={workspaceRef} className={styles.workspace} data-game-layout="split" aria-label="My Games">
    <div className={styles.body}>
      <ProfileGlassCard className={styles.library}>
        <header className={styles.libraryHeading}><h1>My Games</h1><ProfileSaveStatus active={runtime?.librarySaving}/><div className={styles.libraryActions}><button className={ownerStyles.panelButton} disabled={!runtime?.importSteam||runtime.busy||refreshingSteam} onClick={() => void syncSteamLibrary()}><ArrowClockwise size={16} aria-hidden="true" />{refreshingSteam ? "Syncing…" : "Refresh Sync"}</button><button className={ownerStyles.panelButton} disabled={runtime?.busy} onClick={() => setSteamOpen(true)}><SteamLogoIcon size={16} />Import Steam</button><span className={styles.actionDivider} aria-hidden="true"/><button className={ownerStyles.panelButton} onClick={addGame}><Plus size={14} aria-hidden="true" />Add game</button></div></header>
        <div className={styles.libraryGroups}>{gameGroups.map(group => <section key={group.id} className={styles.gameGroup} data-game-group={group.id} data-game-empty={group.availableCategories.length === 0} aria-label={group.title}><header className={styles.groupHeader}><div className={styles.groupTitleRow}><h2 className={styles.groupHeading}>{group.title}</h2></div><div className={styles.groupFilters}><button className={styles.groupFavoriteFilter} aria-label={"Favorite " + group.title.toLowerCase()} aria-pressed={group.filter.favorites} onClick={() => updateFilters(group.id, { favorites: !group.filter.favorites })}><Heart size={13} weight={group.filter.favorites ? "fill" : "regular"} aria-hidden="true" />Favorites</button>{<ProfileSelect label={"Filter " + group.title.toLowerCase() + " by category"} value={group.filter.category} onChange={category => updateFilters(group.id, { category })} options={[{ value: "all", label: "All categories" }, ...stringOptions(group.availableCategories)]} />}<ProfileSelect label={"Sort " + group.title.toLowerCase()} value={group.filter.sort} onChange={sort => updateFilters(group.id, { sort })} options={[{ value: "added", label: "Default order" }, { value: "name", label: "A to Z" }, { value: "playtime", label: "Playtime" }, group.id === "fps" ? { value: "rank", label: "Rank" } : { value: "completion", label: "Completion" }]} /></div></header><div className={styles.libraryGrid}>{group.items.slice(group.page * group.pageSize, (group.page + 1) * group.pageSize).map(record => { return <ProfileLibraryGameCard key={record.gameId} record={record} maxHours={maxHours} position={selectedIds.includes(record.gameId) ? selectedIds.indexOf(record.gameId) + 1 : undefined} onEdit={() => edit(record)} onFavorite={() => toggleFavorite(record)} onRemove={() => onRecordsChange(records.filter(item => item.gameId !== record.gameId))} />; })}{!group.items.length && <p className={styles.emptyGroup}>No {group.title.toLowerCase()} added yet.</p>}</div>
        <footer className={styles.pagination}><span>{group.page + 1} / {group.pages}</span><div><button aria-label={"Previous " + group.title.toLowerCase() + " page"} disabled={group.page === 0} onClick={() => setGroupPages(value => ({ ...value, [group.id]: group.page - 1 }))}><ArrowLeft size={16} aria-hidden="true" /></button><button aria-label={"Next " + group.title.toLowerCase() + " page"} disabled={group.page === group.pages - 1} onClick={() => setGroupPages(value => ({ ...value, [group.id]: group.page + 1 }))}><ArrowRight size={16} aria-hidden="true" /></button></div></footer></section>)}</div>
      </ProfileGlassCard>
      <div className={styles.side}>
        <ProfileStoryStats records={records} onAdd={() => addGame()} />


        <ProfileGlassCard className={styles.categoryCard} data-category-empty={records.length === 0}>{records.length ? <><h2>Game categories</h2><CategoryRadar records={records} /></> : <ProfileEmptyContent title="Game categories" action="Add games" onAction={() => addGame()} />}</ProfileGlassCard>
        <ProfileGlassCard className={styles.suggestions}><h2>For your library</h2><div className={`${styles.suggestionRows} ${styles.gameGroup} ${styles.suggestionLibrary}`}>{visibleSuggestions.map(game => <ProfileSuggestedGameCard key={game.id} game={game} />)}</div><div className={styles.suggestionControls}><button aria-label="Previous game suggestions" disabled={suggestionPages < 2} onClick={() => setSuggestionIndex((suggestionPage + suggestionPages - 1) % suggestionPages)}><ArrowLeft size={16} aria-hidden="true" /></button><span>{suggestionPage + 1} / {suggestionPages}</span><button aria-label="Next game suggestions" disabled={suggestionPages < 2} onClick={() => setSuggestionIndex((suggestionPage + 1) % suggestionPages)}><ArrowRight size={16} aria-hidden="true" /></button></div></ProfileGlassCard>
      </div>
    </div>
    <Dialog.Root open={open} onOpenChange={value=>{if(savingSteam)return;if(!value){steamPreviewRequest.current++;setRefreshingSteam(false);}setOpen(value);}}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay}/><ProfileDialogContent className={`${styles.editor} ${!picked ? pickerStyles.catalogDialog : ""}`} data-game-picker={!picked} data-game-picked={Boolean(picked)} onCloseAutoFocus={event=>{event.preventDefault();if(editorTrigger.current?.isConnected)editorTrigger.current.focus({preventScroll:true});}} aria-describedby={undefined}>
      <div className={styles.editorHeading}><Dialog.Title>{editingId?"Edit game":picked?"Add game":"Add a game"}</Dialog.Title>{draft&&batch.length>1&&<span className={styles.batchProgress} role="status">Game {batch.findIndex(record=>record.gameId===draft.gameId)+1} of {batch.length}<span>{batchRecords().filter(record=>reviewedGames[record.gameId]===gameEntryReviewKey(record)).length} confirmed</span></span>}<Dialog.Close disabled={savingSteam} aria-label="Close game editor"><X size={19} aria-hidden="true"/></Dialog.Close></div>
      {!picked?<><ProfileGamePicker catalogTab={catalogTab} onTab={setCatalogTab} query={query} onQuery={value=>{setQuery(value);setBrowsePage(1);setRemoteResults([]);setHasMore(false);setSearchState("Searching games…");}} collection={browseCollection} onCollection={value=>{setBrowseCollection(value);setBrowsePage(1);setQuery("");setRemoteResults([]);setHasMore(false);setSearchState("Searching games…");}} games={results} status={seeded ? "" : searchState} onPick={toggleBatch} selectedIds={batch.map(record=>record.gameId)} selectionLimit={10} isAdded={game=>hasLibraryGame(game,records,profileGameCatalog)} hasMore={hasMore || Boolean(seeded?.hasMore)} onMore={()=>{setBrowsePage(page=>page+1);setSearchState("Searching games…");}}/><footer className={styles.batchFooter}><span role="status">{batch.length} / 10 games selected</span><button type="button" disabled={!batch.length} onClick={()=>openBatchRecord(batch[0])}>Edit selected games <ArrowRight size={16} aria-hidden="true"/></button></footer></>:draft&&<form onSubmit={save} className={styles.gameForm}>
        {batch.length>0&&<nav className={styles.batchTabs} aria-label="Selected games">{batchRecords().map((record,index)=><button type="button" key={record.gameId} aria-pressed={draft.gameId===record.gameId} onClick={event=>{openBatchRecord(record);event.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});}}><ProfileGameImage game={libraryGame(record)!} size={28}/><span>{libraryGame(record)?.name}</span><small>{reviewedGames[record.gameId]===gameEntryReviewKey(record)?<Check size={12} aria-label="Confirmed"/>:index+1}</small></button>)}</nav>}
        <div className={styles.selectedGame}><ProfileGameImage game={picked} size={64}/><div><strong>{picked.name}</strong><ProfileGameCategories game={picked}/></div>{!editingId&&<button type="button" onClick={()=>{if(batch.length)setBatch(batchRecords());setPicked(null);setDraft(null);}}>Change</button>}</div>
        {(draft.steamImportAvailable||draft.source==="steam")&&<div className={styles.modeOptions}><button type="button" aria-pressed={draft.mode==="linked"} disabled={refreshingSteam||savingSteam||runtime?.busy} onClick={()=>{if(draft.mode==="linked")return;if(runtime)void refreshSteam();else setDraft({...draft,mode:"linked"});}}><SteamLogoIcon size={16}/>Steam</button><button type="button" aria-pressed={draft.mode==="manual"} disabled={refreshingSteam||savingSteam} onClick={()=>setDraft({...draft,mode:"manual"})}><PencilSimple size={16} aria-hidden="true"/>Manual</button></div>}
        <div className={styles.editorColumns}>
          <div className={styles.identityColumn}><div className={styles.classificationFields}><fieldset className={styles.choiceField}><legend>Show in</legend><div className={styles.choiceButtons}>{[{value:"story",label:"Variety games"},{value:"fps",label:"FPS games"}].map(option=><button type="button" key={option.value} aria-pressed={(draft.libraryGroup??gameLibraryGroup(picked))===option.value} onClick={()=>setDraft({...draft,libraryGroup:option.value as GameGroupId})}>{option.label}</button>)}</div></fieldset><fieldset className={styles.choiceField}><legend>Platform</legend><div className={styles.choiceButtons}>{[{value:"pc",label:"PC"},{value:"mobile",label:"Mobile"}].map(option=><button type="button" key={option.value} aria-pressed={(draft.platform??(isMobileGame(picked)?"mobile":"pc"))===option.value} onClick={()=>setDraft({...draft,platform:option.value as "mobile"|"pc"})}>{option.label}</button>)}</div></fieldset></div>
            {draft.mode!=="linked"&&<div className={styles.gamertagField}><div className={styles.gamertagHeading}><label htmlFor="library-gamertag-enabled">Add gamertag</label><button id="library-gamertag-enabled" type="button" role="switch" aria-checked={gamertags[draft.gameId]??Boolean(draft.username)} aria-controls="library-username" onClick={()=>{const enabled=!(gamertags[draft.gameId]??Boolean(draft.username));setGamertags(current=>({...current,[draft.gameId]:enabled}));if(!enabled)setDraft({...draft,username:""});}}><span aria-hidden="true"/></button></div>{(gamertags[draft.gameId]??Boolean(draft.username))&&<div className={styles.playerNameRow}><input id="library-username" aria-label="Gamertag" autoComplete="off" placeholder={displayName.replace(/\s+/g, "")} value={draft.username} maxLength={60} onChange={event=>setDraft({...draft,username:event.target.value})}/><div className={styles.accountShortcuts}>{accountShortcuts.filter(account=>account.id===gameAccountProvider(picked)&&connections[account.id]?.username).map(({id,name,Icon})=><button type="button" key={id} aria-label={"Use "+name+" gamertag"} onClick={()=>setDraft({...draft,username:connections[id].username,provider:picked.provider})}><Icon size={20}/></button>)}</div></div>}</div>}
          </div>
          <div className={styles.statisticsColumn}>
        {draft.mode==="linked"?<div className={styles.importedStats}>
          <div><span>Playtime</span><strong data-milestone={(draft.hours??0)>=1000}>{draft.hours??"—"}<small> h</small></strong></div>
          <div><span>{recordUsesRank(draft,picked)?"Rank":"Completion"}</span><strong data-milestone={!recordUsesRank(draft,picked)&&draft.completion===100}>{recordUsesRank(draft,picked)?"Unavailable":draft.completion===null?"N/A":draft.completion+"%"}</strong></div>
          <button type="button" className={styles.refreshSteam} disabled={refreshingSteam||savingSteam} onClick={()=>setDraft({...draft,mode:"manual"})}><PencilSimple size={15} aria-hidden="true"/>Enter custom playtime</button>
          {draft.completionStatus==="private"&&<p className={styles.syncError}>Steam profile or Game details are private.</p>}
          {draft.source==="steam"&&<button type="button" className={styles.refreshSteam} disabled={refreshingSteam||savingSteam||runtime?.busy} onClick={()=>void refreshSteam()}><ArrowClockwise size={15} aria-hidden="true"/>{refreshingSteam?"Refreshing…":"Refresh Steam stats"}</button>}
        </div>:<div className={styles.manualStats}>
          <div className={styles.statField}><div className={styles.fieldHeading}><label htmlFor="library-hours-number">Playtime</label><div className={styles.numberField} data-milestone={(draft.hours??0)>=1000}><input id="library-hours-number" aria-describedby="library-hours-hint" inputMode="decimal" placeholder="e.g. 2500" type="number" min="0" max="100000" step="0.01" value={draft.hours??0} onChange={event=>setDraft({...draft,hours:Math.max(0,Math.min(100000,Number(event.target.value)))})}/><span>h</span></div></div><p id="library-hours-hint" className={styles.hoursHint}>Type your exact hours, including 1000+.</p><ProgressSlider id="library-hours" max={Math.max(1000,Math.ceil((draft.hours??0)/1000)*1000)} value={draft.hours??0} onChange={hours=>setDraft({...draft,hours})}/></div>
          <div className={styles.progressFields}><div className={styles.formField}><label htmlFor="library-progress-type">Track progress</label><ProfileSelect id="library-progress-type" label="Track progress" value={draft.rank ? "rank" : "completion"} onChange={value=>setDraft({...draft,rank:value==="rank"?"Unranked":"",completion:value==="rank"?null:draft.completion??0})} options={[...(usesGameRank(picked)?[{value:"rank",label:"Rank"}]:[]),{value:"completion",label:"Completion"}]}/></div>
          {draft.rank?<div className={styles.formField}><label htmlFor="library-rank">Peak rank</label>{picked.rankSystem?<ProfileSelect id="library-rank" label="Peak rank" bold value={draft.rank||"Unranked"} onChange={value=>setDraft({...draft,rank:value})} options={gameRanks(picked).map(rank=>({value:rank.name,label:rank.name,icon:<ProfileRankBadge game={picked} rank={rank.name} size={22}/>}))}/>:<input id="library-rank" value={draft.rank} placeholder="Unranked" maxLength={60} onChange={event=>setDraft({...draft,rank:event.target.value})}/>}</div>:<div className={styles.statField}><div className={styles.fieldHeading}><label htmlFor="library-completion-number">Completion</label><div className={styles.numberField} data-milestone={draft.completion===100}><input id="library-completion-number" type="number" min="0" max="100" value={draft.completion??0} onChange={event=>setDraft({...draft,completion:Math.max(0,Math.min(100,Number(event.target.value)))})}/><span>%</span></div></div><ProgressSlider id="library-completion" max={100} value={draft.completion??0} onChange={completion=>setDraft({...draft,completion})}/></div>}
          </div></div>}          </div>
        </div>
        <footer className={styles.formFooter}><button type="button" disabled={savingSteam} onClick={()=>{if(editingId){steamPreviewRequest.current++;setRefreshingSteam(false);setOpen(false);}else {const index=batch.findIndex(record=>record.gameId===draft.gameId);if(index>0){openBatchRecord(batchRecords()[index-1]);}else {if(batch.length)setBatch(batchRecords());setPicked(null);setDraft(null);}}}}>{editingId?"Cancel":batch.findIndex(record=>record.gameId===draft.gameId)>0?"Previous":"Back"}</button><button className={ownerStyles.panelButton} type="submit" disabled={savingSteam||refreshingSteam||Boolean(!steamPreview&&editingId&&JSON.stringify(draft)===JSON.stringify(records.find(record=>record.gameId===editingId)))}><>{nextBatchGame?<ArrowRight size={16} aria-hidden="true"/>:<Check size={16} aria-hidden="true"/>}</>{savingSteam?"Saving…":editingId?"Save changes":nextBatchGame?"Next":batch.length?`Add ${batch.length} ${batch.length===1?"game":"games"}`:"Add game"}</button></footer>
      </form>}
    </ProfileDialogContent></Dialog.Portal></Dialog.Root>
    {steamOpen && <ProfileSteamImport connected={Boolean(connections.steam?.verified)} records={records} onClose={()=>setSteamOpen(false)} />}
  </section>;
}
