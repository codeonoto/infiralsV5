"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {Dialog} from "radix-ui";
import {ArrowRight,Check,MagnifyingGlass,X} from "@phosphor-icons/react";
import {SteamLogoIcon} from "@/components/brand-icons";
import {profileFetch,ProfileClientError} from "@/lib/member-profile/client";
import {useProfileRuntime} from "./profile-runtime";
import {ProfileCheckbox} from "./profile-form-controls";
import {ProfileGameCategories} from "./profile-game-categories";
import {profileToast} from "./profile-toast";
import {profileGameCatalog,type LibraryGame,type LibraryRecord} from "./profile-games-model";
import {expandGameSearch} from "@/lib/member-profile/game-discovery.mjs";
import {gameNameKey,hasLibraryGame} from "@/lib/member-profile/game-catalog.mjs";
import styles from "./profile-steam-import.module.css";
import base from "./profile-my-games.module.css";
type SteamGame={appid:number;game:LibraryGame;hours:number};
export function ProfileSteamImport({connected,records,onClose}:{connected:boolean;records:LibraryRecord[];onClose:()=>void}) {
  const runtime=useProfileRuntime();
  const ownerKey=runtime?.ownerKey;
  const [games,setGames]=useState<SteamGame[]>([]);
  const [selected,setSelected]=useState<number[]>([]);
  const [query,setQuery]=useState("");
  const [loading,setLoading]=useState(Boolean(connected&&ownerKey));
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [saving,setSaving]=useState(false);
  const requestKey=useRef<string|null>(null);
  const available=games.filter(game=>!hasLibraryGame(game.game,records,profileGameCatalog));
  const selectedAvailable=selected.filter(id=>available.some(game=>game.appid===id));
  useEffect(()=>{
    if(!connected||!ownerKey)return;
    let active=true;
    void profileFetch<{games:SteamGame[]}>("/steam-import/preview","POST",{},ownerKey).then(result=>{
      if(active){setGames(result.games);setFailed(false);setLoading(false);}
    }).catch(error=>{if(active){setFailed(true);setLoading(false);profileToast.error(error instanceof Error?error.message:"Could not load Steam games.");}});
    return()=>{active=false;};
  },[connected,ownerKey,attempt]);
  function toggle(appid:number) {
    if(saving)return;
    requestKey.current=null;
    setSelected(current=>{const valid=current.filter(id=>available.some(game=>game.appid===id));return valid.includes(appid)?valid.filter(id=>id!==appid):valid.length<10?[...valid,appid]:valid;});
  }
  async function submit() {
    if(!runtime?.importSteam||!selectedAvailable.length||saving)return;
    requestKey.current??=crypto.randomUUID();setSaving(true);
    try{await runtime.importSteam(selectedAvailable,requestKey.current);onClose();}
    catch(error) { if(error instanceof ProfileClientError&&error.code==='SAVE_GAMES_FIRST')profileToast.error(error.message); }
    finally{setSaving(false);}
  }
  const visible=available.filter(game=>gameNameKey(expandGameSearch(game.game.name)).includes(gameNameKey(expandGameSearch(query))));
  return <Dialog.Root open onOpenChange={open=>{if(!open&&!saving)onClose();}}><Dialog.Portal><ProfileDialogOverlay className={base.overlay}/><ProfileDialogContent className={`${base.editor} ${styles.dialog}`} aria-describedby={undefined} onEscapeKeyDown={event=>{if(saving)event.preventDefault();}}>
    <header className={styles.heading}><SteamLogoIcon size={26}/><div><Dialog.Title>Import Steam</Dialog.Title></div><Dialog.Close disabled={saving} aria-label="Close Steam import"><X size={19} aria-hidden="true"/></Dialog.Close></header>
    {!connected||!ownerKey?<div className={styles.empty}><SteamLogoIcon size={42}/><h3>Connect your Steam account</h3>{runtime?<button onClick={()=>{onClose();runtime.navigate("public-profile:connections");}}>Go to Connections<ArrowRight size={16} aria-hidden="true"/></button>:<Link href="/account/profile/edit?section=public-profile&panel=connections">Open account Connections</Link>}</div>:<>
      <label className={styles.search}><MagnifyingGlass size={18} aria-hidden="true"/><input type="search" aria-label="Search your Steam games" placeholder="Search your Steam games" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <div className={styles.summary}><span>{available.length} games</span><button type="button" disabled={loading||saving||!visible.length} onClick={()=>{requestKey.current=null;setSelected(selectedAvailable.length?[]:visible.slice(0,10).map(game=>game.appid));}}>{selectedAvailable.length?"Clear selection":"Select first 10"}</button></div>
      <div className={styles.list} aria-busy={loading}>{loading?<p role="status">Loading your Steam library…</p>:failed?<div className={styles.empty}><p>Could not load your library.</p><button onClick={()=>{setLoading(true);setAttempt(value=>value+1);}}>Try again</button></div>:visible.length?visible.map(game=><div key={game.appid} className={styles.game}><ProfileCheckbox label={`Import ${game.game.name}`} checked={selected.includes(game.appid)} disabled={saving||(!selected.includes(game.appid)&&selectedAvailable.length>=10)} onChange={()=>toggle(game.appid)}/><Image src={game.game.icon} data-logo-tone={game.game.iconTone} alt="" width={40} height={40} unoptimized/><div><strong>{game.game.name}</strong><ProfileGameCategories game={game.game}/></div><span className={styles.hours}><strong>{game.hours.toLocaleString(undefined,{maximumFractionDigits:1})}</strong><small>hours</small></span></div>):<p>No games available to import.</p>}</div>
      <footer className={styles.footer}><span>{selectedAvailable.length} / 10 selected</span><button type="button" disabled={!selectedAvailable.length||saving||runtime?.busy} onClick={()=>void submit()}><Check size={16} aria-hidden="true"/>{saving?"Importing…":`Import ${selectedAvailable.length||"games"}`}</button></footer>
    </>}
  </ProfileDialogContent></Dialog.Portal></Dialog.Root>;
}
