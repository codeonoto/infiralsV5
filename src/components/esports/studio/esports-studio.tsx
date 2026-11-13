"use client";
import Link from "next/link";
import { useSiteTheme, SiteThemeControl } from "@/components/site-theme";
import { esportsThemeVariables } from "@/lib/esports/accent-color";
import {managesAllGames,canManageGame,canManageCollection} from "@/lib/esports/studio-permissions.mjs";
import { useEffect,useLayoutEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeftIcon,ArrowCounterClockwiseIcon,ArrowClockwiseIcon,ArrowSquareOutIcon,BroadcastIcon,CaretLeftIcon,CaretRightIcon,CheckCircleIcon,ClockCounterClockwiseIcon,DesktopIcon,DeviceMobileIcon,DotsThreeIcon,TableIcon,DownloadSimpleIcon,TrashIcon,NewspaperIcon,RankingIcon,EyeIcon,FloppyDiskIcon,GameControllerIcon,ListIcon,ShieldCheckIcon,SignInIcon,SlidersHorizontalIcon,TrophyIcon,UsersThreeIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { StudioMatches } from "./studio-matches";
import { StudioLiveFeed } from "./studio-live-feed";
import type { StudioTeamSource } from "@/lib/esports/studio-team-import";
import { BrandLogo } from "@/components/brand-logo";
import { esportsDefault,esportsDefaultDisplay } from "../hub-fonts";
import { EsportsAccountControls } from "../esports-account-controls";
import { EsportsAccentBackground } from "../esports-accent-background";
import { studioAccent } from "@/lib/esports/studio-theme";
import { esportsHref } from "@/lib/esports/section-navigation";
import { eventImportTime } from "@/lib/esports/live-status";
import { type StudioDocument } from "@/lib/esports/studio-model";
import type { StudioAccess } from "@/lib/esports/studio-server";
import { useStudioEditor } from "./use-studio-editor";
import { useStudioFeedback } from "./use-studio-feedback";
import { downloadStudioFile } from "./studio-match-editor";
import { StudioPreview } from "./studio-preview";
import { StudioEventEditor } from "./studio-event-editor";
import { StudioBroadcastEditor } from "./studio-broadcast-editor";
import { StudioAwardsEditor } from "./studio-awards-editor";
import { esportsGames,type GameId,type BmsdCheckpoint } from "@/lib/esports/types";
import { StudioDeletedEvents } from "./studio-deleted-events";
import { StudioRankings } from "./studio-rankings";
import { StudioNewsroom } from "./studio-newsroom";
import { StudioAutomation } from "./studio-automation";
import { StudioPointsTable } from "./studio-points-table";
import { StudioTeams } from "./studio-teams";
import { StudioStatistics } from "./studio-statistics";
import { StudioImportButton } from "./studio-import-dialog";
import { StudioWholeEvent } from "./studio-whole-event";
import { StudioDialog } from "./studio-dialog";
import { StudioNewEvent } from "./studio-new-event";
import { StudioEventHeader,StudioEventSummary } from "./studio-event-header";
import clean from "../workspace-default.module.css";
import rail from "../esports-sidebar.module.css";
import s from "./studio.module.css";
import "../esports-scrollbars.css";
import {EsportsScrollbarTheme} from "../esports-scrollbars";
const studioGames=["bgmi","pubgm","ffmax"] as const;
const sections=[
  {id:"matches",label:"Matches",icon:GameControllerIcon,tone:"green"},
  {id:"broadcasts",label:"Broadcasts",icon:BroadcastIcon,tone:"orange"},
  {id:"live",label:"Live Feed",icon:BroadcastIcon,tone:"orange"},
  {id:"event",label:"Event details",icon:SlidersHorizontalIcon,tone:"blue"},
  {id:"teams",label:"Teams & rosters",icon:UsersThreeIcon,tone:"purple"},
  {id:"points",label:"Points table",icon:TableIcon,tone:"blue"},
  {id:"awards",label:"Awards",icon:TrophyIcon,tone:"purple"},
  {id:"statistics",label:"Statistics",icon:UsersThreeIcon,tone:"blue"},
  {id:"history",label:"History",icon:ClockCounterClockwiseIcon,tone:"blue"},
  {id:"access",label:"Editor access",icon:ShieldCheckIcon,tone:"orange"},
] as const;
type Section=typeof sections[number]["id"];
export function EsportsStudio({access,seeds,initialEventId,initialNow,teamSources=[],archiveStandings={},initialWorkspace="events"}:{access:StudioAccess;seeds:StudioDocument[];initialEventId?:string;initialNow:number;teamSources?:StudioTeamSource[];archiveStandings?:Record<string,BmsdCheckpoint>;initialWorkspace?:"events"|"deleted"}){
  const {mode:studioColorMode}=useSiteTheme();
  const studioThemeVariables=esportsThemeVariables(studioAccent,studioColorMode);
  const router=useRouter();
  const allowed=(d:StudioDocument)=>studioGames.includes(d.event.game as "bgmi"|"pubgm"|"ffmax");
  const editor=useStudioEditor({...access,records:access.records.filter(r=>allowed(r.draft))},seeds.filter(allowed),initialEventId),d=editor.draft;
  const [workspace,setWorkspace]=useState<"events"|"rankings"|"news"|"automation"|"deleted">(initialWorkspace),[newsDirty,setNewsDirty]=useState(false);
  const [deleteEventOpen,setDeleteEventOpen]=useState(false),[eventDeleting,setEventDeleting]=useState(false);
  const [emptyDesk,setEmptyDesk]=useState<GameId|null>(null);
  const activeGame:GameId=emptyDesk??d?.event.game??(access.gameIds?.[0] as GameId|undefined)??"bgmi";
  const [section,setSection]=useState<Section>("matches"),[layout,setLayout]=useState<"split"|"editor">("editor"),[collapsed,setCollapsed]=useState(false),[mobileOpen,setMobileOpen]=useState(false);
  const [matchId,setMatchId]=useState(d?.matches.filter(m=>m.stageId===d.stageId).at(-1)?.id??""),[review,setReview]=useState(false);
  const [newsChrome,setNewsChrome]=useState<HTMLDivElement|null>(null);
  const [cancelVersion,setCancelVersion]=useState(0);
  const [pendingSection,setPendingSection]=useState<Section|null>(null);
  const [createChoice,setCreateChoice]=useState(false),[wholeMode,setWholeMode]=useState<"create"|"update"|null>(null);
  const [newOpen,setNewOpen]=useState(false),[portalContainer,setPortalContainer]=useState<HTMLDivElement|null>(null);
  const [accessTarget,setAccessTarget]=useState(""),[accessRole,setAccessRole]=useState("game_editor"),[assigned,setAssigned]=useState<string[]>([]),[accessBusy,setAccessBusy]=useState(false);
  const [clock,setClock]=useState(initialNow);
  const manager=canManageCollection({role:access.role}),owner=access.role==="owner",ready=access.state==="ready";
  const rootRef=useRef<HTMLDivElement>(null),topRef=useRef<HTMLElement>(null),workspaceRef=useRef<HTMLElement>(null),contextRef=useRef<HTMLDivElement>(null),previewBeforeReview=useRef(false);
  const match=d?.matches.find(m=>m.id===matchId&&m.stageId===d.stageId)??d?.matches.filter(m=>m.stageId===d.stageId).at(-1);
  const expiry=editor.record?.published?.liveUntil;
  const effectiveNow=Math.max(clock,Date.parse(editor.record?.publishedAt??"")||0);
  useStudioFeedback(editor.message,editor.errors);
  useEffect(()=>{if(!expiry&&workspace!=="deleted")return;const timer=window.setInterval(()=>setClock(Date.now()),workspace==="deleted"?60000:1000);return()=>window.clearInterval(timer);},[expiry,workspace]);
  useEffect(()=>{if(!mobileOpen)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setMobileOpen(false);};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[mobileOpen]);
  useLayoutEffect(()=>{
    const root=rootRef.current;if(!root)return;
    const nodes=[topRef.current,workspaceRef.current,contextRef.current],properties=["--studio-header-height","--studio-workspace-height","--studio-context-height"];
    const measure=()=>nodes.forEach((node,i)=>root.style.setProperty(properties[i],(node?Math.ceil(node.getBoundingClientRect().height):0)+"px"));
    measure();const observer=new ResizeObserver(measure);nodes.forEach(node=>{if(node)observer.observe(node);});return()=>observer.disconnect();
  },[ready,d?.event.id,emptyDesk,workspace]);
  function navigate(id:Section){if(id===section)return;if(editor.dirty){setPendingSection(id);return;}setSection(id);if(id==="live")setLayout("editor");setReview(false);}
  function switchPending(discard=false){if(discard){editor.cancel();setCancelVersion(v=>v+1);}if(pendingSection){setSection(pendingSection);if(pendingSection==="live")setLayout("editor");setPendingSection(null);}else if(editor.pendingId)editor.load(editor.pendingId);setReview(false);}
  function cancelSection(){editor.cancel();setCancelVersion(v=>v+1);}
  function openCreate(){if(editor.dirty){notify.info("Save or cancel this section before creating an event.");return;}setCreateChoice(true);}
  function closeReview(){setReview(false);setLayout(previewBeforeReview.current?"split":"editor");}
  function reviewPublish(){previewBeforeReview.current=layout==="split";setReview(true);setLayout("split");}
  function loadEvent(id:string){setEmptyDesk(null);editor.select(id);setReview(false);if(section==="live")setLayout("editor");setMatchId("");setMobileOpen(false);}
  async function publish(){if(await editor.perform(d?.status==="completed"?"finalize":"publish"))closeReview();}
  async function createEvent(next:StudioDocument){
    if(editor.dirty){notify.info("Save or cancel this section before creating an event.");return false;}
    editor.create(next);setSection("event");setMatchId("");setReview(false);
    if(!await editor.perform("save",next)){setNewOpen(false);return false;}
    editor.setMessage("Event created.");return true;
  }
  function changeWorkspace(next:"events"|"rankings"|"news"|"automation"){
    if(editor.dirty||newsDirty){notify.info("Save or cancel your changes before switching workspaces.");return;}
    if(workspace==="deleted"){const url=new URL(window.location.href);url.pathname="/admin/esports";window.history.replaceState(null,"",url);}
    setWorkspace(next);setReview(false);setLayout("editor");setMobileOpen(false);
  }
  async function eventAction(id:string,revision:number,restore=false,force=false){
    setEventDeleting(true);
    try{const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:force?"force-delete-event":restore?"restore-event":"delete-event",id,revision})}),result=await response.json();if(!response.ok)throw Error(result.error);editor.cancel();window.location.reload();}
    catch(error){notify.error(error instanceof Error?error.message:"Could not update event.");}finally{setEventDeleting(false);}
  }
  const sectionInfo=sections.find(v=>v.id===section)!;
  const status=editor.busy==="save"?"Saving":editor.busy?"Updating":editor.conflict?"New version available":editor.errors.length?"Needs attention":editor.dirty?"Unsaved changes":"Saved";
  const brand=<span className={rail.brandLockup}><span className={rail.brandStamp}><BrandLogo decorative/></span><span className={rail.brandWord}>INFIRALS<small>ESPORTS STUDIO ROOM</small></span></span>;
  const moreActions=d?<details className={s.moreActions}><summary aria-label="More event actions"><DotsThreeIcon size={22} aria-hidden="true"/></summary><div><button type="button" disabled={!editor.canUndo||Boolean(editor.busy)} onClick={editor.undo}><ArrowCounterClockwiseIcon size={16} aria-hidden="true"/>Undo edit</button><button type="button" disabled={!editor.canRedo||Boolean(editor.busy)} onClick={editor.redo}><ArrowClockwiseIcon size={16} aria-hidden="true"/>Redo edit</button><button type="button" onClick={()=>downloadStudioFile(d.event.id+".json",JSON.stringify(d,null,2),"application/json")}><DownloadSimpleIcon size={16} aria-hidden="true"/>Export event data</button>{editor.record?.published&&<Link target="_blank" rel="noopener" href={esportsHref(d.event.game,(editor.record.published.status==="ongoing"?"ongoing":"events")+"/"+d.event.id)}><ArrowSquareOutIcon size={16} aria-hidden="true"/>Open published event</Link>}{editor.conflict&&<button type="button" onClick={()=>void editor.reload()}>Load latest version</button>}</div></details>:null;
  return <div ref={rootRef} className={[s.studio,clean.page,esportsDefault.variable,esportsDefaultDisplay.variable].join(" ")} style={studioThemeVariables} data-ui-theme="default" data-color-mode={studioColorMode} data-studio-theme="global" data-nav-tone="dark" data-collapsed={collapsed} data-mobile-open={mobileOpen} data-layout={layout}>
    <div className={s.layout}><EsportsAccentBackground/>{mobileOpen&&<button className={s.backdrop} aria-label="Close Studio navigation" onClick={()=>setMobileOpen(false)}/>}
      <aside className={s.rail} aria-label="Studio games">
        <Link href="/admin/esports" className={s.brand} aria-label="INFIRALS Esports Studio Room">{brand}</Link>
        <div className={s.railBody}>{[{name:"Mobile",icon:DeviceMobileIcon,ids:["bgmi","pubgm","ffmax","codm"]},{name:"PC",icon:DesktopIcon,ids:["valorant","cs2","pubg"]}].map(platform=><div className={s.gamePlatform} key={platform.name}><span className={s.navLabel}><platform.icon size={16} aria-hidden="true"/><span>{platform.name}</span></span><nav className={s.gameNavigation} aria-label={platform.name+" game desks"}>{esportsGames.filter(game=>platform.ids.includes(game.id)&&(managesAllGames(access.role)||access.gameIds?.includes(game.id)||access.records.some(record=>record.draft.event.game===game.id))).map(game=><button type="button" key={game.id} aria-pressed={workspace!=="deleted"&&activeGame===game.id} aria-label={game.label} disabled={!ready} onClick={()=>{if(editor.dirty||newsDirty){notify.info("Save or cancel your changes before switching games.");return;}if(workspace==="deleted")changeWorkspace("events");const target=editor.documents.find(v=>v.event.game===game.id);if(target)loadEvent(target.event.id);else{setEmptyDesk(game.id);setReview(false);}setMobileOpen(false);}}><span>{game.label}</span><small>{game.short}</small></button>)}</nav></div>)}</div>
        {owner&&<nav className={s.studioUtilities} aria-label="Studio utilities"><Link href="/admin/esports/deleted-events" aria-current={workspace==="deleted"?"page":undefined} onClick={event=>{if(editor.dirty||newsDirty){event.preventDefault();notify.info("Save or cancel your changes before opening deleted events.");}}}><TrashIcon size={18} aria-hidden="true"/><span>Deleted events</span></Link></nav>}<div className={s.railFooter}><Link href={esportsHref(activeGame)}><ArrowLeftIcon size={17} aria-hidden="true"/><span>Back to esports</span></Link><button type="button" className={s.collapseButton} aria-label={collapsed?"Expand Studio sidebar":"Collapse Studio sidebar"} aria-expanded={!collapsed} onClick={()=>setCollapsed(v=>!v)}>{collapsed?<CaretRightIcon size={17}/>:<CaretLeftIcon size={17}/>}</button></div>
      </aside>
      <div ref={setPortalContainer} data-esports-scroll-theme="" data-studio-body className={s.body}><EsportsScrollbarTheme accent={studioAccent} colorMode={studioColorMode}/>
        <div className={s.pinnedBars}><header ref={topRef} className={s.top}><div className={s.topIdentity}><button className={s.mobileMenu} type="button" aria-label="Open Studio games" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(v=>!v)}><ListIcon size={22}/></button><h1>Esports Studio Room</h1><nav className={s.workspaceSwitch} aria-label="Studio areas">{[{id:"events",label:"Events",icon:GameControllerIcon},{id:"rankings",label:"Rankings",icon:RankingIcon},{id:"news",label:"News Feed",icon:NewspaperIcon},{id:"automation",label:"Automation",icon:ClockCounterClockwiseIcon}].filter(area=>area.id==="events"||manager).map(area=><button type="button" key={area.id} aria-pressed={workspace===area.id} onClick={()=>changeWorkspace(area.id as "events"|"rankings"|"news"|"automation")}><area.icon size={16} aria-hidden="true"/><span>{area.label}</span></button>)}</nav></div><div className={s.topActions}><SiteThemeControl/>{ready&&workspace==="events"&&<><span className={s.saveIndicator} title={status} aria-label={status}><CheckCircleIcon size={18} aria-hidden="true"/></span>{section!=="live"&&<button type="button" disabled={Boolean(emptyDesk)} aria-pressed={layout==="split"&&!review} onClick={()=>{if(review)closeReview();else setLayout(v=>v==="split"?"editor":"split");}}><EyeIcon size={17} aria-hidden="true"/>Live preview</button>}{review?<button type="button" onClick={closeReview}>Close review</button>:<button type="button" className={s.primary} disabled={!d||Boolean(emptyDesk)||Boolean(editor.busy)} onClick={reviewPublish}>Publish</button>}</>}<div className={s.accountZone}><EsportsAccountControls accent={studioAccent} colorMode={studioColorMode}/></div></div></header>
        {ready&&workspace==="news"&&manager&&<div ref={setNewsChrome} className={s.newsChrome}/>}
        {ready&&workspace==="events"&&d&&!emptyDesk&&<div ref={contextRef} className={s.eventContext}><StudioEventHeader document={d} events={editor.documents.filter(allowed)} onSelect={loadEvent} onCreate={openCreate} owner={(manager||canManageGame({role:access.role,game_ids:access.gameIds},d.event.game))&&d.event.game!=="ffmax"} tools={<><button type="button" disabled={Boolean(editor.busy)} onClick={()=>setWholeMode("update")}>Update event</button>{owner&&<button type="button" disabled={Boolean(editor.busy)} onClick={()=>setDeleteEventOpen(true)}><TrashIcon size={16} aria-hidden="true"/>Delete event</button>}{moreActions}</>}/></div>}
        {workspace==="events"&&<nav ref={workspaceRef} className={s.workspaceTabs} aria-label="Studio workspace">{sections.filter(v=>v.id!=="access"||owner).map(item=><button type="button" key={item.id} disabled={!ready||Boolean(emptyDesk)} aria-current={section===item.id?"page":undefined} onClick={()=>navigate(item.id)}><item.icon size={16} aria-hidden="true"/>{item.label}</button>)}</nav>}</div>
        <main id="main" className={s.main}>
          {!ready?<section className={s.accessGate}><ShieldCheckIcon size={38} aria-hidden="true"/><h2>Esports Studio Room</h2><Link className={s.buttonLink} href="/auth?returnTo=%2Fadmin%2Fesports"><SignInIcon size={17} aria-hidden="true"/>Sign in</Link></section>:workspace==="deleted"?<StudioDeletedEvents container={portalContainer} onForceDelete={(id,revision)=>void eventAction(id,revision,false,true)} events={access.deleted??[]} now={effectiveNow} busy={eventDeleting} onRestore={(id,revision)=>void eventAction(id,revision,true)}/>:workspace==="news"?(manager?<StudioNewsroom chromeContainer={newsChrome} key={activeGame} game={activeGame} events={editor.records.filter(record=>record.revision>0).map(record=>record.draft)} canDelete={owner} canEditCategories={managesAllGames(access.role)} container={portalContainer} onDirty={setNewsDirty}/>:<section className={s.panel}><h2>News Feed</h2><p>Studio owner access is required to manage news.</p></section>):workspace==="automation"?<StudioAutomation key={activeGame} game={activeGame} administrator={managesAllGames(access.role)} onDirty={setNewsDirty}/>:workspace==="rankings"?(manager?<StudioRankings key={activeGame} game={activeGame} container={portalContainer} onDirty={setNewsDirty}/>:<section className={s.panel}><h2>Rankings</h2><p>Studio owner access is required to manage rankings.</p></section>):d&&!emptyDesk?<>

            <div className={s.split}>
                <section key={d.event.id+"-"+cancelVersion} className={s.editorColumn} aria-label={sectionInfo.label+" editor"} data-tone={sectionInfo.tone}>
                  {section!=="access"&&<header className={s.sectionSaveBar}><h2>{sectionInfo.label}</h2>{section!=="points"&&<div className={s.actions}>{["matches","broadcasts","teams","awards","event"].includes(section)&&<StudioImportButton document={d} kinds={section==="matches"?["matches","players"]:section==="broadcasts"?["broadcasts"]:section==="teams"?["teams"]:section==="awards"?["awards"]:["event"]} container={portalContainer} edit={editor.edit}/>}<button type="button" disabled={!editor.dirty||Boolean(editor.busy)} onClick={cancelSection}>Cancel</button><button type="button" className={s.primary} disabled={!editor.dirty||Boolean(editor.busy)} onClick={()=>void editor.perform("save")}><FloppyDiskIcon size={17} aria-hidden="true"/>{editor.busy==="save"?"Saving…":"Save "+(section==="history"?"restored draft":sectionInfo.label.toLowerCase())}</button></div>}</header>}
                  {section==="points"&&<StudioPointsTable document={d} now={effectiveNow} container={portalContainer} archiveStandings={archiveStandings[d.event.id]}/>}
                  {section==="statistics"&&<StudioStatistics document={d} onEditMatches={()=>navigate("matches")} documents={[...editor.documents.filter(v=>v.event.id!==d.event.id),d]} sources={teamSources} game={d.event.game}/>}
                  {section==="matches"&&<StudioMatches document={d} edit={editor.edit} container={portalContainer} onSelectMatch={setMatchId}/>}
                  {section==="live"&&<StudioLiveFeed document={d} record={editor.record} edit={editor.edit} now={effectiveNow} showPreview={!review}/>}
                  {section==="event"&&<><StudioEventSummary document={d}/><StudioEventEditor key={d.event.id} document={d} edit={editor.edit}/></>}
                  {section==="teams"&&<StudioTeams key={d.event.id} draft={d} edit={editor.edit} container={portalContainer} sources={[...editor.documents.map(doc=>({id:doc.event.id,name:doc.event.name,game:doc.event.game,endsOn:doc.event.endsOn,teams:doc.event.archive!.teams,artwork:doc.artwork})),...teamSources.filter(source=>!editor.documents.some(doc=>doc.event.id===source.id))]}/>}
                  {section==="broadcasts"&&<StudioBroadcastEditor key={d.event.id} document={d} edit={editor.edit} container={portalContainer}/>}
                  {section==="awards"&&<StudioAwardsEditor document={d} edit={editor.edit}/>}
                  {section==="history"&&<section className={s.panel}><header className={s.panelHeader}><h2>Saved versions</h2><button type="button" disabled={Boolean(editor.busy)||editor.dirty} onClick={()=>void editor.reload()}>Refresh history</button></header><ol className={s.history}>{editor.record?.history.map(row=><li key={row.revision}><div><strong>Revision {row.revision}</strong><span className={s.statusChip} data-tone={row.action==="save"?"blue":"green"}>{row.action==="save"?"Draft":row.action}</span><time>{eventImportTime(row.at)}</time><p>{row.note||"No update note"}</p></div><button type="button" disabled={Boolean(editor.busy)||editor.dirty} onClick={async()=>{try{const response=await fetch("/api/admin/esports?event="+d.event.id+"&revision="+row.revision,{cache:"no-store"}),result=await response.json();if(!response.ok)throw new Error(result.error);editor.edit(v=>Object.assign(v,result.document));editor.setMessage("Revision "+row.revision+" restored as a draft.");}catch(e){editor.setErrors([e instanceof Error?e.message:"Could not restore version."]);}}}>Restore draft</button></li>)}</ol>{!editor.record?.history.length&&<div className={s.empty}>No saved versions.</div>}</section>}
                  {section==="access"&&owner&&<section className={s.panel}><header className={s.panelHeader}><h2>Studio members</h2></header><ul className={s.members}>{access.members.map(member=><li key={member.id}><ShieldCheckIcon size={18} aria-hidden="true"/><span>{member.label??member.id}<small>{member.role==="owner"?"Owner · all games":member.role==="game_editor"?"Game Editor · "+(member.gameIds??[]).join(", "):member.role==="coowner"?"Coowner":member.role==="article_editor"?"Article Editor":member.role}</small></span><button type="button" disabled={member.role==="owner"} onClick={()=>{setAccessTarget(member.label??member.id);setAccessRole(member.role);setAssigned(member.gameIds??[]);}}>Manage</button></li>)}</ul><h3 className={s.sectionTitle}>Assign access</h3><div className={s.fields}><label className={s.fullField}>Account email or username<input value={accessTarget} onChange={e=>setAccessTarget(e.target.value)} autoComplete="off"/></label><label>Role<select value={accessRole} onChange={e=>setAccessRole(e.target.value)}><option value="game_editor">Game Editor</option><option value="article_editor">Article Editor</option><option value="coowner">Coowner</option><option value="admin">Admin</option><option value="revoke">Remove access</option></select></label></div>{accessRole==="game_editor"&&<fieldset><legend>Assigned games</legend>{esportsGames.map(game=><label className={s.check} key={game.id}><input type="checkbox" checked={assigned.includes(game.id)} onChange={e=>setAssigned(ids=>e.target.checked?[...ids,game.id]:ids.filter(id=>id!==game.id))}/>{game.label}</label>)}</fieldset>}<button type="button" className={s.primary} disabled={accessBusy||!accessTarget.trim()} onClick={async()=>{setAccessBusy(true);editor.setMessage("");editor.setErrors([]);try{const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"access",account:accessTarget,role:accessRole,gameIds:assigned})}),result=await response.json();if(!response.ok)throw new Error(result.error);editor.setMessage("Studio access updated.");router.refresh();}catch(e){editor.setErrors([e instanceof Error?e.message:"Could not update access."]);}finally{setAccessBusy(false);}}}>{accessBusy?"Saving…":"Save access"}</button><button type="button" disabled={accessBusy} onClick={()=>{setAccessTarget("");setAccessRole("game_editor");setAssigned([]);}}>Cancel</button></section>}
                </section>
              {layout==="split"&&<StudioPreview key={d.event.id} document={d} record={editor.record} matchId={match?.id??""} section={section} now={effectiveNow} focus="match" review={review} onCloseReview={closeReview} onClosePreview={()=>setLayout("editor")} onPublish={()=>void publish()} onNoteChange={note=>editor.edit(v=>{v.note=note;})} publishing={Boolean(editor.busy)}/>}
            </div>
          </>:<section className={[s.panel,s.deskEmpty].join(" ")}><h2>{esportsGames.find(game=>game.id===activeGame)?.label} events</h2><p>No Studio events are available for this game yet.</p></section>}
        </main>
      </div>
      {d&&deleteEventOpen&&<StudioDialog title="Delete event?" container={portalContainer} onClose={()=>setDeleteEventOpen(false)} applyLabel="Delete event" disabled={eventDeleting} onApply={()=>void eventAction(d.event.id,editor.record?.revision??0)}><p>Move “{d.event.name}” and all its stages, matches and results to Deleted events? It will be hidden from the local esports preview, including published versions.</p><p>Restore it from Deleted events within 28 days. After that, saved event data and history are permanently removed. Shared images remain stored. Unsaved edits will not be kept.</p></StudioDialog>}

      {d&&createChoice&&<StudioDialog title="Create event" container={portalContainer} onClose={()=>setCreateChoice(false)}><div className={s.stageCards}><button type="button" onClick={()=>{setCreateChoice(false);setNewOpen(true);}}>Create manually</button><button type="button" onClick={()=>{setCreateChoice(false);setWholeMode("create");}}>Create by script</button></div></StudioDialog>}
      {d&&wholeMode&&<StudioWholeEvent base={d} mode={wholeMode} knownIds={editor.documents.map(v=>v.event.id)} container={portalContainer} onClose={()=>setWholeMode(null)} onApply={async next=>{if(wholeMode==="create")return createEvent(next);editor.edit(v=>Object.assign(v,next));return true;}}/>}
      {newOpen&&<StudioNewEvent open onOpenChange={setNewOpen} game={d?.event.game==="bgmi"?"bgmi":"pubgm"} container={portalContainer} templates={editor.documents.filter(allowed)} allowedGames={managesAllGames(access.role)?undefined:access.gameIds??[]} onCreate={createEvent}/>}
      <Dialog.Root open={Boolean(editor.pendingId||pendingSection)} onOpenChange={open=>{if(!open){editor.setPendingId(null);setPendingSection(null);}}}><Dialog.Portal container={portalContainer}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.switchDialog} aria-describedby={undefined}><Dialog.Title>Save changes before switching?</Dialog.Title><div className={s.actions}><button type="button" disabled={Boolean(editor.busy)} onClick={async()=>{if(!editor.dirty||await editor.perform("save"))switchPending();}}>Save & switch</button><button type="button" disabled={Boolean(editor.busy)} onClick={()=>switchPending(true)}>Discard changes</button><Dialog.Close asChild><button type="button">Keep editing</button></Dialog.Close></div></Dialog.Content></Dialog.Portal></Dialog.Root>
    </div>
  </div>;
}
