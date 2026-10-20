"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { profileFetch } from "@/lib/member-profile/client";
import { useSearchParams } from "next/navigation";
import { useProfileRuntime } from "./profile-runtime";
import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { ChartBar, Eye, EyeSlash, LinkBreak, ShieldCheck, ArrowLeft, ArrowRight, Check, Globe, PlugsConnected, Plus, X } from "@phosphor-icons/react";
import { KickLogoIcon, DiscordLogoIcon, EpicGamesLogoIcon, GithubLogoIcon, TwitchLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, SpotifyLogoIcon, PlaystationLogoIcon, SteamLogoIcon, XboxLogoIcon, XLogoIcon, YoutubeLogoIcon } from "@/components/brand-icons";
import { validProfileLink } from "./profile-link-model";
import { profileToast } from "./profile-toast";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileConnectionMethod } from "./profile-connection-method";
import { ProfileDiscordGuide } from "./profile-discord-guide";
import type { ProfileConnection, ProfileConnectionMap } from "./profile-editor-model";
import styles from "./profile-owner-panels.module.css";

const socials = [
  { id: "spotify", name: "Spotify", Icon: SpotifyLogoIcon },
  { id: "linkedin", name: "LinkedIn", Icon: LinkedinLogoIcon },
  { id: "youtube", name: "YouTube", Icon: YoutubeLogoIcon },
  { id: "instagram", name: "Instagram", Icon: InstagramLogoIcon },
  { id: "x", name: "X", Icon: XLogoIcon },
  { id: "github", name: "GitHub", Icon: GithubLogoIcon },
  { id: "discord", name: "Discord", Icon: DiscordLogoIcon },
  { id: "twitch", name: "Twitch", Icon: TwitchLogoIcon, color: "#9146ff" },
  { id: "kick", name: "Kick", Icon: KickLogoIcon },
  { id: "website", name: "Website", Icon: Globe },
];
const gaming = [
  { id: "steam", name: "Steam", Icon: SteamLogoIcon },
  { id: "epic", name: "Epic Games", Icon: EpicGamesLogoIcon },
  { id: "xbox", name: "Xbox", Icon: XboxLogoIcon },
  { id: "playstation", name: "PlayStation", Icon: PlaystationLogoIcon },
];
type Group = "social" | "gaming";
const empty: ProfileConnection = { username: "", url: "" };

export function ProfileConnectionSettings({ socialConnections, gameConnections, onSocialChange, onGameChange, embedded = false }: { socialConnections: ProfileConnectionMap; gameConnections: ProfileConnectionMap; onSocialChange: (connections: ProfileConnectionMap) => void; onGameChange: (connections: ProfileConnectionMap) => void; embedded?: boolean }) {
  const runtime = useProfileRuntime();
  const params=useSearchParams();
  const returningProvider=params.get("connectionProvider");
  const returningEntry=[...socials.map(item=>({...item,group:"social" as Group})),...gaming.map(item=>({...item,group:"gaming" as Group}))].find(item=>item.id===returningProvider);
  const returningFlow=params.get("connectionFlow")??"";
  const validReturningFlow=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(returningFlow)?returningFlow:"";
  const editorTrigger = useRef<HTMLElement | null>(null);
  const [countEditor, setCountEditor] = useState<{id:string;name:string;connection:ProfileConnection} | null>(null);
  const [countDraft, setCountDraft] = useState("");
  const [countSaving, setCountSaving] = useState(false);
  const [page, setPage] = useState(0);
  const [openingProvider, setOpeningProvider] = useState<string | null>(null);
  const openingRef = useRef(false);
  const [picker, setPicker] = useState(false);
  const [editor, setEditor] = useState<{ group: Group; id: string; verifyOnly?: boolean; autoAvailable?: boolean } | null>(returningEntry ? {group:returningEntry.group,id:returningEntry.id,verifyOnly:true,autoAvailable:true}:null);
  const [draft, setDraft] = useState<ProfileConnection>(empty);
  
  const [proofReview, setProofReview] = useState("unavailable");
  const [verification, setVerification] = useState<string | null>(null);
  const [error, setErrorState] = useState("");
  function setError(value: string) { setErrorState(value); if (value) profileToast.error(value); }
  const Frame = embedded ? ProfileGlassCard : "section";
  function closeEditor() {
    setPicker(false);setEditor(null);
    const url=new URL(window.location.href);
    for(const key of ["connectionProvider","connectionFlow","connectionResult"])url.searchParams.delete(key);
    window.history.replaceState(null,"",url.pathname+url.search+url.hash);
  }
  function connections(group: Group): ProfileConnectionMap { if (group !== "social" || !runtime) return group === "social" ? socialConnections : gameConnections; const saved = Object.fromEntries(Object.entries(socialConnections).filter(([id]) => id !== "discord")); return runtime.discord ? { ...saved, discord: { username: runtime.discord.username, url: runtime.discord.url, verified: true } } : saved; }
  function update(group: Group, next: ProfileConnectionMap) { (group === "social" ? onSocialChange : onGameChange)(next); }
  async function edit(group: Group, id: string, verifyOnly = false) {
    if (openingRef.current) return;
    openingRef.current = true; setOpeningProvider(id);
    try {
      const availability = runtime && id !== "website" && id !== "discord"
        ? await profileFetch<{ available: boolean }>(`/connections/${id}/availability`, "GET", undefined, runtime.ownerKey)
        : { available: false };
      if (verifyOnly && !availability.available) { profileToast.info("Account verification for this platform is not available yet. You can keep using your manual link."); return; }
      setDraft(connections(group)[id] ?? empty); setError(""); setPicker(false);
      setEditor({ group, id, verifyOnly, autoAvailable: availability.available });
    } catch (error) { setError(error instanceof Error ? error.message : "Could not check account linking."); } finally { openingRef.current = false; setOpeningProvider(null); }
  }
  function remove(group: Group, id: string) { const next = { ...connections(group) }; delete next[id]; update(group, next); }
  const original = editor ? connections(editor.group)[editor.id] ?? empty : empty;
  const dirty = draft.username !== original.username || draft.url !== original.url;
  function save(event: FormEvent) {
    event.preventDefault(); if (!editor || !dirty) return;
    const url = draft.url.trim();
    if (url && !validProfileLink(editor.id, url)) { setError("Use a valid HTTPS profile URL for this provider, without tracking parameters."); return; }
    if (!draft.username.trim()) { setError("Enter a username or website name."); return; }
    if (editor.group === "social" && !url) { setError("Enter your website address."); return; }
    update(editor.group, { ...connections(editor.group), [editor.id]: { username: draft.username.trim(), url } });
    setPage(0); setEditor(null); if (!runtime) profileToast.success("Connection applied to this design session.");
  }
  const providers = [...socials.map(item => ({...item, group:"social" as Group})), ...gaming.map(item => ({...item, group:"gaming" as Group}))].sort((a,b)=>(a.id==="discord"?-2:a.id==="spotify"?-1:0)-(b.id==="discord"?-2:b.id==="spotify"?-1:0));
  const hasConnections = providers.some(item => connections(item.group)[item.id]);
  function card() {
    const entries = providers.filter(item => connections(item.group)[item.id]);
    if (entries.length === 0) return <div className={styles.connectionsEmpty}>
      <span className={styles.connectionsEmptyIcon}><PlugsConnected size={28} aria-hidden="true" /></span>
      <h3>Connect your accounts</h3>
      <p>Add your social and gaming profiles to show them here.</p>
      <button type="button" onClick={event => { editorTrigger.current = event.currentTarget; setPicker(true); }}><Plus size={16} aria-hidden="true" />Connect</button>
    </div>;
    const pages = Math.max(1, Math.ceil(entries.length / 12));
    const current = Math.min(page, pages - 1);
    const slots = entries.slice(current * 12, current * 12 + 12).map(item=>({...item,empty:false}));
    return <div className={styles.connectionCard} aria-label="Connected accounts"><div className={styles.providerRows}>{entries.length===0&&<p>No accounts connected yet. Choose Connect to add one.</p>}{slots.map(({ id, name, Icon, group, empty: vacant }) => vacant ? <button key={id} className={styles.connectionEmpty} onClick={event => { editorTrigger.current = event.currentTarget; setPicker(true); }}><Plus size={22} aria-hidden="true" /><span>Connect</span></button> : <div className={styles.providerRow} key={id}><span className={styles.providerLogo}><Icon size={23} aria-hidden="true" /></span><div className={styles.providerIdentity}><strong>{name}</strong><span>{connections(group)[id].displayName || connections(group)[id].username}{id !== "discord" && <> · {connections(group)[id].verified ? "Verified" : connections(group)[id].verificationExample ? "Verified example" : "Unverified"}</>}</span>{id === "youtube" && connections(group)[id].verified && <span className={styles.providerSubscribers}>{connections(group)[id].subscriberCountHidden ? "Subscribers hidden" : connections(group)[id].count !== undefined ? `${new Intl.NumberFormat("en-US").format(connections(group)[id].count!)} subscribers` : "Subscribers unavailable"}</span>}</div><div className={styles.connectionRowActions}>{["youtube","instagram","x","linkedin","twitch","kick"].includes(id) && !connections(group)[id].verified && <button className={styles.providerAction} disabled={runtime?.busy} aria-label={`Edit ${name} follower count`} title="Set follower count" onClick={() => { const connection=connections(group)[id]; setCountEditor({id,name,connection}); setCountDraft(connection.manualCount === undefined ? "" : String(connection.manualCount)); }}><ChartBar size={16} aria-hidden="true" /></button>}{!runtime && connections(group)[id].verificationExample && <><ShieldCheck size={16} color="#248548" aria-label="Ownership verified design example" /><button className={styles.providerAction} aria-label={`Disconnect ${name} verification example`} onClick={() => { update(group, { ...connections(group), [id]: { username: connections(group)[id].username, url: connections(group)[id].url } }); setProofReview("revoked"); }}>Disconnect</button></>}{runtime && id !== "website" && id !== "discord" && !connections(group)[id].verified && <button className={styles.providerAction} aria-label={`Verify ${name} ownership`} title={`Verify ${name}`} disabled={runtime.busy} onClick={event => { editorTrigger.current = event.currentTarget; void edit(group, id, true); }}><ShieldCheck size={14} aria-hidden="true" /></button>}{!runtime && <button className={styles.providerAction} aria-label={`Verify ${name} ownership`} onClick={() => { setProofReview(connections(group)[id].verificationExample ? "verified" : "unavailable"); setVerification(name); }}><ShieldCheck size={14} aria-hidden="true" /></button>}{id === "discord" && runtime?.discord ? <button className={styles.providerAction} disabled={runtime.busy} title={runtime.discord.visible ? "Hide Discord from public profile" : "Show Discord on public profile"} aria-label={runtime.discord.visible ? "Hide Discord from public profile" : "Show Discord on public profile"} onClick={() => { void runtime.setDiscordVisible(!runtime.discord!.visible).catch(error => setError(error.message)); }}>{runtime.discord.visible ? <EyeSlash size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</button> : <button className={styles.providerAction} disabled={runtime?.busy} title={`Unlink ${name}`} aria-label={`Unlink ${name}`} onClick={() => { if (runtime) void runtime.disconnect(id).catch(error => setError(error.message)); else remove(group, id); }}><LinkBreak size={14} aria-hidden="true" /></button>}</div></div>)}</div><footer className={styles.connectionPagination}><span>{current + 1} / {pages}</span><button aria-label={"Previous connections"} disabled={current === 0} onClick={() => setPage(current - 1)}><ArrowLeft size={14} aria-hidden="true" /></button><button aria-label={"Next connections"} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ArrowRight size={14} aria-hidden="true" /></button></footer></div>;
  }
  const selected = (editor?.group === "social" ? socials : gaming).find(item => item.id === editor?.id);
  return <Frame className={embedded ? styles.embeddedConnections : styles.workspace} aria-labelledby="connections-settings-title"><header className={styles.heading}><h2 id="connections-settings-title">Connections</h2>{hasConnections && <button type="button" className={styles.panelButton} onClick={event=>{editorTrigger.current=event.currentTarget;setPicker(true);}}><Plus size={16} aria-hidden="true"/>Connect</button>}</header><div className={styles.connectionGrid}>{card()}</div>
    <Dialog.Root open={picker || editor !== null} onOpenChange={open => { if (!open) closeEditor(); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.editor} onCloseAutoFocus={event => { event.preventDefault(); if (editorTrigger.current?.isConnected) editorTrigger.current.focus(); }}><div className={styles.editorHeading}><Dialog.Title>{picker ? "Connect an account" : selected?.name}</Dialog.Title><Dialog.Close aria-label="Close connection editor"><X size={19} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>{picker ? "Choose a profile to add." : (editor?.id === "website" ? "Add the website you want to show on your public profile." : editor?.verifyOnly ? "Sign in with the provider to verify your account." : "Choose how to connect your account.")}</Dialog.Description>
      {picker ? <div className={styles.providerPicker}>{providers.filter(provider => !connections(provider.group)[provider.id]).map(({ id, name, Icon, group }) => <button key={id} disabled={openingProvider !== null} aria-busy={openingProvider === id} onClick={() => edit(group, id)}><Icon size={24} aria-hidden="true" />{openingProvider === id ? "Opening…" : name}</button>)}</div> : selected?.id === "discord" ? <ProfileDiscordGuide onNavigate={() => { setEditor(null); runtime?.navigate("account:sign-in"); }} /> : selected && editor?.id !== "website" ? <ProfileConnectionMethod verifyOnly={editor?.verifyOnly ?? false} autoAvailable={editor?.autoAvailable ?? true} initialFlowId={selected.id===returningProvider?validReturningFlow:""} authorizationFailed={selected.id===returningProvider&&params.get("connectionResult")==="failed"} key={selected.id} provider={selected.id} name={selected.name} logo={<selected.Icon size={32} aria-hidden="true" />} onSaved={closeEditor} /> : <form onSubmit={save}><label htmlFor="provider-username">Website name</label><input id="provider-username" value={draft.username} required maxLength={60} onChange={event => setDraft(current => ({ ...current, username: event.target.value }))} /><label htmlFor="provider-url">Website address</label><input id="provider-url" type="url" value={draft.url} aria-invalid={Boolean(error)} placeholder="https://" onChange={event => { setDraft(current => ({ ...current, url: event.target.value })); setError(""); }} />{error && <p role="alert">{error}</p>}<button className={styles.save} type="submit" disabled={!dirty}>{runtime ? "Save connection" : "Apply to draft"} <Check size={16} aria-hidden="true" /></button></form>}
    </ProfileDialogContent></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={countEditor !== null} onOpenChange={open => { if(!open&&!countSaving)setCountEditor(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay}/><ProfileDialogContent className={styles.editor}><div className={styles.editorHeading}><Dialog.Title>{countEditor?.name} {countEditor?.id === "youtube" ? "subscribers" : "followers"}</Dialog.Title><Dialog.Close disabled={countSaving} aria-label="Close follower count editor"><X size={19} aria-hidden="true"/></Dialog.Close></div><Dialog.Description>{countEditor?.id === "kick" ? "Our current Kick integration cannot sync follower counts. Add your follower count manually to show Kick in your Social Hub. Leave blank to keep it in Connections." : "Add a manual count to show this account in your Social Hub. Leave blank to keep it in Connections."}</Dialog.Description><form onSubmit={async event => { event.preventDefault(); if(!countEditor||countSaving)return; const count=countDraft.trim()===""?null:Number(countDraft); if(count!==null&&(!Number.isSafeInteger(count)||count<0||count>1_000_000_000_000)){profileToast.error("Enter a whole number from 0 to 1,000,000,000,000.");return;} setCountSaving(true); try { if(runtime)await runtime.saveManualCount(countEditor.id,count,countEditor.connection.username,countEditor.connection.url); else {const connection={...countEditor.connection};delete connection.manualCount; if(connection.countSource==="manual"){delete connection.count;delete connection.countSource;} if(count!==null){connection.manualCount=count;if(connection.count===undefined){connection.count=count;connection.countSource="manual";}} update("social",{...socialConnections,[countEditor.id]:connection});} setCountEditor(null);profileToast.success("Follower count saved.");} catch(error){profileToast.error(error instanceof Error?error.message:"Could not save follower count.");} finally {setCountSaving(false);} }}><label htmlFor="manual-follower-count">{countEditor?.id === "youtube" ? "Subscriber count" : "Follower count"}</label><input id="manual-follower-count" type="number" inputMode="numeric" min="0" max="1000000000000" step="1" value={countDraft} disabled={countSaving} onChange={event=>setCountDraft(event.target.value)} placeholder="Enter count"/><button className={styles.save} type="submit" disabled={countSaving||runtime?.busy}>{countSaving?"Saving…":"Save count"}<Check size={16} aria-hidden="true"/></button></form></ProfileDialogContent></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={verification !== null} onOpenChange={open => { if (!open) setVerification(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.editor}><div className={styles.editorHeading}><Dialog.Title>Verify {verification}</Dialog.Title><Dialog.Close aria-label="Close verification"><X size={19} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>Ownership verification requires signing in on the provider. This design session is not connected to provider authorization; no verified badge has been granted.</Dialog.Description><label>Verification design state<select value={proofReview} onChange={event => { setProofReview(event.target.value); const social = socials.find(item => item.name === verification); const provider = social ?? gaming.find(item => item.name === verification); if (provider) { const group: Group = social ? "social" : "gaming"; update(group, { ...connections(group), [provider.id]: { ...connections(group)[provider.id], verificationExample: event.target.value === "verified" } }); } }}>{["unavailable","pending","verified","collision","revoked"].map(state => <option key={state}>{state}</option>)}</select></label><p role="status">{proofReview === "verified" ? <span style={{color:"#248548"}}><ShieldCheck size={18} aria-hidden="true" />Ownership verified · example only</span> : proofReview === "pending" ? "Waiting for provider authorization · example" : proofReview === "collision" ? "This provider account is linked to another member. No accounts are merged." : proofReview === "revoked" ? "Verification removed. Manual profile details retained." : "Verification unavailable. Keep using manual details."}</p><p>Editing identity details requires verification again. Disconnect keeps manual details; profile connections and sign-in methods are separate.</p></ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </Frame>;
}



