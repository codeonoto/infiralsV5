"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { esportsThemeVariables } from "@/lib/esports/accent-color";
import {managesAllGames,canManageGame,canManageCollection,canEditArticles,canPublishEsports} from "@/lib/esports/studio-permissions.mjs";
import { useEffect,useLayoutEffect,useRef,useState } from "react";
import type { CSSProperties } from "react";
import { WorkspaceSwitcher } from "@/components/admin/workspace-switcher";
import { ArrowCounterClockwiseIcon,ArrowClockwiseIcon,ArrowSquareOutIcon,ArrowUpRightIcon,DotsThreeIcon,DownloadSimpleIcon,TrashIcon,NewspaperIcon,RankingIcon,EyeIcon,FloppyDiskIcon,GameControllerIcon,ShieldCheckIcon,SignInIcon,SlidersHorizontalIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { StudioMatches } from "./studio-matches";
import { StudioLiveFeed } from "./studio-live-feed";
import type { StudioTeamSource } from "@/lib/esports/studio-team-import";
import { BrandLogo } from "@/components/brand-logo";
import { esportsDefault,esportsDefaultDisplay } from "../hub-fonts";
import { EsportsAccountControls } from "../esports-account-controls";
import { esportsHref } from "@/lib/esports/section-navigation";
import { eventImportTime } from "@/lib/esports/live-status";
import { type StudioDocument } from "@/lib/esports/studio-model";
import type { StudioAccess } from "@/lib/esports/studio-server";
import { useStudioEditor } from "./use-studio-editor";
import { useStudioFeedback } from "./use-studio-feedback";
import { downloadStudioFile } from "./studio-match-editor";
import { StudioWebsitePreview } from "./studio-website-preview";
import { StudioPreview } from "./studio-preview";
import { StudioEventEditor } from "./studio-event-editor";
import { StudioBroadcastEditor } from "./studio-broadcast-editor";
import { StudioAwardsEditor } from "./studio-awards-editor";
import { esportsGames,esportsPlatforms,type GameId,type BmsdCheckpoint } from "@/lib/esports/types";
import { StudioDeletedEvents } from "./studio-deleted-events";
import { StudioRankings } from "./studio-rankings";
import { StudioNewsroom } from "./studio-newsroom";
import { StudioPointsTable } from "./studio-points-table";
import { StudioTeams } from "./studio-teams";
import { StudioStatistics } from "./studio-statistics";
import { StudioVersionHistory } from "./studio-version-history";
import { StudioNativeCoverage } from "./studio-article-coverage";
import { StudioImportButton } from "./studio-import-dialog";
import { StudioWholeEvent } from "./studio-whole-event";
import { StudioDialog } from "./studio-dialog";
import { StudioNewEvent } from "./studio-new-event";
import { StudioCreateCompetition } from "./studio-create-competition";
import { StudioEventSummary } from "./studio-event-header";
import { StudioEventLibrary } from "./studio-event-library";
import { StudioGameSettings } from "./studio-game-settings";
import { StudioEventAccess, StudioEventCommand, StudioEventNavigation, studioEventSections as sections, type StudioEventSection as Section } from "./studio-event-chrome";
import { StudioEditorButton, StudioEditorSection } from "./studio-editor-ui";
import studioNav from "./studio-navigation-control.module.css";
import type { CompetitionSummary, ImportedEventRecord } from "@/lib/esports/competition";
import { useRouter } from "next/navigation";
import { studioEventDirectory, type StudioEventEntry, type StudioEventPage } from "@/lib/esports/studio-events-directory";
import { EsportsAccentControl } from "../esports-sidebar";
import { EsportsLocalClock } from "../esports-local-clock";
import { EsportsAccentBackground } from "../esports-accent-background";
import { useEsportsAccent } from "../use-esports-accent";
import { useEsportsColorMode } from "../use-esports-color-mode";
import clean from "../workspace-default.module.css";
import rail from "../esports-sidebar.module.css";
import page from "@/components/ui/page-design.module.css";
import s from "./studio.module.css";
import workbench from "./studio-workbench.module.css";
import "../esports-scrollbars.css";
import {EsportsScrollbarTheme} from "../esports-scrollbars";
const studioGames: readonly GameId[] = ["bgmi","pubgm","ffmax"];
const StudioCompetitionEditor = dynamic(() => import("./studio-competition-editor").then(module => module.StudioCompetitionEditor));
const stations = [
  { id: "events", label: "Events", icon: GameControllerIcon },
  { id: "rankings", label: "Rankings", icon: RankingIcon },
  { id: "news", label: "News Feed", icon: NewspaperIcon },
  { id: "settings", label: "Game settings", icon: SlidersHorizontalIcon },
] as const;
type Station = typeof stations[number]["id"];

export function EsportsStudio({access,seeds,initialEventId,initialNow,initialGame,teamSources=[],archiveStandings={},initialWorkspace="events",readOnly=false,competitionSummaries=[],directoryPartial=false,sharedCreation=false,initialEntry,initialDirectory,directoryGames=[]}:{access:StudioAccess;seeds:StudioDocument[];initialEventId?:string;initialNow:number;initialGame?:GameId;teamSources?:StudioTeamSource[];archiveStandings?:Record<string,BmsdCheckpoint>;initialWorkspace?:Station|"deleted";readOnly?:boolean;competitionSummaries?:CompetitionSummary[];directoryPartial?:boolean;sharedCreation?:boolean;initialEntry?:StudioEventEntry;initialDirectory?:StudioEventPage;directoryGames?:GameId[]}){
  const { accent, setAccent } = useEsportsAccent();
  const router = useRouter();
  const { colorMode: studioColorMode, setColorMode } = useEsportsColorMode();
  const studioThemeVariables = esportsThemeVariables(accent, studioColorMode) as CSSProperties;

  const allowed=(d:StudioDocument)=>studioGames.includes(d.event.game);
  const nativeRecords=access.records.filter(record=>allowed(record.draft));
  const nativeSeeds=seeds.filter(allowed);
  const [initialEvent]=useState(() => initialEventId && initialWorkspace === "events" ? initialEntry ??
    studioEventDirectory([...nativeSeeds,...nativeRecords.map(record=>record.draft)],nativeRecords,competitionSummaries).find(initialEventId) : undefined);
  const [directoryVisited,setDirectoryVisited]=useState(Boolean(initialEvent));
  const editor=useStudioEditor({...access,records:nativeRecords},nativeSeeds,initialEvent?.competition ? undefined : initialEvent?.id,readOnly),d=editor.draft;
  const saveEvent = editor.perform;
  const [competitionRecords,setCompetitionRecords]=useState(competitionSummaries);
  const [competitionEvent,setCompetitionEvent]=useState<StudioEventEntry|null>(initialEvent?.competition ? initialEvent : null);
  const [workspace,setWorkspace]=useState<Station|"deleted">(initialWorkspace),[newsDirty,setNewsDirty]=useState(false);
  const [eventOpen,setEventOpen]=useState(Boolean(initialEvent && !initialEvent.competition));
  const [deleteEventOpen,setDeleteEventOpen]=useState(false),[eventDeleting,setEventDeleting]=useState(false);
  const [deskGame,setDeskGame]=useState<GameId|null>(initialEvent?.game??initialGame??null);
  const editingEvent = workspace === "events" && eventOpen && !!d;
  const hasOpenEvent = editingEvent || Boolean(competitionEvent);
  const activeGame:GameId=(editingEvent ? d.event.game : competitionEvent?.game ?? deskGame)??d?.event.game??(access.gameIds?.[0] as GameId|undefined)??"bgmi";
  const directory = studioEventDirectory(editor.documents, editor.records, competitionRecords);
  const [section,setSection]=useState<Section>("matches"),[layout,setLayout]=useState<"split"|"editor">("editor");
  const [matchId,setMatchId]=useState(d?.matches.filter(m=>m.stageId===d.stageId).at(-1)?.id??""),[review,setReview]=useState(false);
  const [newsChrome,setNewsChrome]=useState<HTMLDivElement|null>(null);
  const [websitePreview,setWebsitePreview]=useState(false);
  const [cancelVersion,setCancelVersion]=useState(0);
  const [createChoice,setCreateChoice]=useState(false),[wholeMode,setWholeMode]=useState<"create"|"update"|null>(null);
  const [newOpen,setNewOpen]=useState(false),[portalContainer,setPortalContainer]=useState<HTMLDivElement|null>(null);

  const [clock,setClock]=useState(initialNow);
  const manager=canManageCollection({role:access.role}),owner=access.role==="owner",ready=access.state==="ready";
  const canPublish=canPublishEsports(access.role);
  const createGames = (["bgmi", "pubgm"] as const).filter(game => managesAllGames(access.role) || canManageGame({ role: access.role, game_ids: access.gameIds }, game));
  const createGame = deskGame ? createGames.find(game => game === deskGame) : createGames.find(game => game === activeGame) ?? createGames[0];
  const sharedGames = esportsGames.map(game => game.id).filter(game => canManageGame({ role: access.role, game_ids: access.gameIds }, game));
  const sharedGame = deskGame ? sharedGames.find(game => game === deskGame) : sharedGames.find(game => game === activeGame) ?? sharedGames[0];
  const rootRef=useRef<HTMLDivElement>(null),topRef=useRef<HTMLElement>(null),previewBeforeReview=useRef(false);
  const [eventBars,setEventBars]=useState<HTMLDivElement|null>(null);
  const focusEventView = useRef(false);
  const match=d?.matches.find(m=>m.id===matchId&&m.stageId===d.stageId)??d?.matches.filter(m=>m.stageId===d.stageId).at(-1);
  const expiry=editor.record?.published?.liveUntil;
  const effectiveNow=Math.max(clock,Date.parse(editor.record?.publishedAt??"")||0);
  useStudioFeedback(editor.message,editor.errors);
  useEffect(()=>{if((!expiry||!editingEvent)&&workspace!=="deleted")return;const timer=window.setInterval(()=>setClock(Date.now()),workspace==="deleted"?60000:1000);return()=>window.clearInterval(timer);},[expiry,workspace,editingEvent]);
  useEffect(() => {
    if (!editingEvent || readOnly) return;
    function saveOnShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveEvent("save");
      }
    }
    window.addEventListener("keydown", saveOnShortcut);
    return () => window.removeEventListener("keydown", saveOnShortcut);
  }, [editingEvent, readOnly, saveEvent]);
  useEffect(() => {
    if (!focusEventView.current || workspace !== "events") return;
    const heading = document.getElementById(hasOpenEvent ? "studio-active-event" : "studio-events-title");
    if (heading) { focusEventView.current = false; heading.focus(); }
  }, [hasOpenEvent, workspace, deskGame, d?.event.id, competitionEvent?.id]);
  useLayoutEffect(()=>{
    const root=rootRef.current;if(!root)return;
    const measure=()=>{
      const headerHeight = topRef.current?.offsetHeight ?? 0;
      root.style.setProperty("--studio-header-height", `${headerHeight}px`);
      root.style.setProperty("--studio-event-bars-height", `${eventBars?.offsetHeight ?? 0}px`);
      root.style.setProperty("--es-topbar-height", `${headerHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (topRef.current) observer.observe(topRef.current);
    if (eventBars) observer.observe(eventBars);
    return () => observer.disconnect();
  },[eventBars]);
  function navigate(id:Section){if(id===section)return;setSection(id);if(id==="live")setLayout("editor");setReview(false);}
  function switchPending(discard=false){if(discard){editor.cancel();setCancelVersion(v=>v+1);}if(editor.pendingId)editor.load(editor.pendingId);setReview(false);}
  function cancelSection(){editor.cancel();setCancelVersion(v=>v+1);}
  function openCreate(){
    if (!canLeaveWorkspace()) return;
    if (!sharedCreation && d && d.event.game === createGame) setCreateChoice(true);
    else setNewOpen(true);
  }
  function closeReview(){setReview(false);setLayout(previewBeforeReview.current?"split":"editor");}
  function reviewPublish(){previewBeforeReview.current=layout==="split";setReview(true);setLayout("split");}
  function loadEvent(event:StudioEventEntry){
    if (!canLeaveWorkspace()) return;
    setDirectoryVisited(true);
    focusEventView.current = true;
    if(event.competition){
      setEventOpen(false);setCompetitionEvent(event);
      const url=new URL(window.location.href);url.searchParams.set("event",event.id);window.history.replaceState(null,"",url);
      return;
    }
    setCompetitionEvent(null);editor.select(event.id);setEventOpen(true);setSection("matches");setReview(false);setLayout("editor");setMatchId("");
  }
  function updateCompetitionEvent(record:ImportedEventRecord){
    const { draft } = record;
    setCompetitionRecords(events=>events.map(event=>event.id===record.id?{
      ...event,name:draft.name,startsOn:draft.startsOn,endsOn:draft.endsOn,status:draft.status,published:record.published,organizer:draft.organizer,
      bannerSrc:draft.media?.bannerSrc,bannerCredit:draft.media?.bannerCredit,logoSrc:draft.media?.logoSrc,
    }:event));
  }
  async function publish(){if(await editor.perform(d?.status==="completed"?"finalize":"publish"))closeReview();}
  function openCreatedCompetition(record: ImportedEventRecord) {
    const { draft, id, game, checkedAt } = record;
    const summary: CompetitionSummary = {
      id, game, name: draft.name, startsOn: draft.startsOn, endsOn: draft.endsOn, status: draft.status, organizer: draft.organizer,
      coverage: draft.coverage, published: record.published, shared: true, checkedAt, matchCount: 0,
    };
    setCompetitionRecords(records => [...records.filter(item => item.id !== id), summary]);
    setNewOpen(false);
    const entry = studioEventDirectory([], [], [summary]).find(id);
    if (entry) loadEvent(entry);
  }
  async function createEvent(next:StudioDocument){
    if(editor.dirty){notify.info("Save or cancel this section before creating an event.");return false;}
    if(directory.find(next.event.id)){notify.error("That event ID is already in use.");return false;}
    editor.create(next);focusEventView.current=true;setEventOpen(true);setSection("event");setMatchId("");setReview(false);
    if(!await editor.perform("save",next)){setNewOpen(false);return false;}
    editor.load(next.event.id);
    editor.setMessage("Event created.");return true;
  }
  function canLeaveWorkspace(){
    if (editor.busy) { notify.info("Wait for the current change to finish."); return false; }
    if(!editor.dirty&&!newsDirty)return true;
    notify.info("Save or cancel your changes before switching workspaces.");
    return false;
  }
  function changeWorkspace(next:Station){
    if(!canLeaveWorkspace())return;
    const url=new URL(window.location.href);
    if(workspace==="deleted") {
      router.push(next === "events" ? "/admin/esports" : `/admin/esports?area=${next}`);
      return;
    }
    url.searchParams.delete("event");
    url.searchParams.delete("area");
    window.history.replaceState(null,"",url);
    focusEventView.current = next === "events" && (workspace !== "events" || hasOpenEvent);
    setEventOpen(false);setCompetitionEvent(null);setWorkspace(next);setReview(false);setLayout("editor");
  }
  function selectGame(game: GameId | null) {
    if(!canLeaveWorkspace())return;
    if(workspace==="deleted") {
      router.push(game ? `/admin/esports?game=${encodeURIComponent(game)}` : "/admin/esports");
      return;
    }
    if(workspace==="events") changeWorkspace("events");
    setDeskGame(game);
  }
  async function eventAction(id:string,revision:number,restore=false,force=false){
    if (readOnly || eventDeleting) return false;
    setEventDeleting(true);
    try {
      const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:force?"force-delete-event":restore?"restore-event":"delete-event",id,revision})});
      const result=await response.json();
      if(!response.ok||!result.ok)throw Error(result.error||"Could not update event. Reload and try again.");
      if(!restore&&!force){editor.cancel();router.push("/admin/esports/deleted-events");}
      router.refresh();
      return true;
    } catch(error){notify.error(error instanceof Error?error.message:"Could not update event.");return false;}
    finally{setEventDeleting(false);}
  }
  const sectionInfo=sections.find(v=>v.id===section)!;
  const status=editor.busy==="save"?"Saving":editor.busy?"Updating":editor.conflict?"New version available":editor.errors.length?"Needs attention":editor.dirty?"Unsaved changes":editor.record?.revision?"Saved":"Catalog entry";
  const selectableGames = esportsGames.filter(game =>
    (managesAllGames(access.role) || access.gameIds?.includes(game.id) || directoryGames.includes(game.id) || directory.entries.some(event => event.game === game.id)));
  const moreActions = d && <details className={s.moreActions}>
    <summary className={studioNav.control} data-icon-only="true" aria-label="More event actions"><DotsThreeIcon size={22} aria-hidden="true"/></summary>
    <div>
      {canPublish && <button type="button" disabled={readOnly || Boolean(editor.busy)} onClick={event => {
        event.currentTarget.closest("details")?.removeAttribute("open");
        reviewPublish();
      }}><EyeIcon size={16} aria-hidden="true"/>Review changes</button>}
      <button type="button" disabled={Boolean(editor.busy)} onClick={() => setWholeMode("update")}><SlidersHorizontalIcon size={16} aria-hidden="true"/>Update event</button>
      <button type="button" disabled={!editor.canUndo || Boolean(editor.busy)} onClick={editor.undo}><ArrowCounterClockwiseIcon size={16} aria-hidden="true"/>Undo edit</button>
      <button type="button" disabled={!editor.canRedo || Boolean(editor.busy)} onClick={editor.redo}><ArrowClockwiseIcon size={16} aria-hidden="true"/>Redo edit</button>
      <button type="button" onClick={() => downloadStudioFile(d.event.id + ".json", JSON.stringify(d, null, 2), "application/json")}><DownloadSimpleIcon size={16} aria-hidden="true"/>Export event data</button>
      {editor.record?.published && <Link target="_blank" rel="noopener" href={esportsHref(d.event.game,(editor.record.published.status === "ongoing" ? "ongoing" : "events") + "/" + d.event.id)}><ArrowSquareOutIcon size={16} aria-hidden="true"/>Open published event</Link>}
      {editor.conflict && <button type="button" onClick={() => void editor.reload()}>Load latest version</button>}
      {owner && <button type="button" disabled={readOnly || Boolean(editor.busy)} onClick={() => setDeleteEventOpen(true)}><TrashIcon size={16} aria-hidden="true"/>Delete event</button>}
    </div>
  </details>;

  return <div ref={rootRef} className={[page.page,s.studio,clean.page,workbench.workbench,esportsDefault.variable,esportsDefaultDisplay.variable].join(" ")} style={studioThemeVariables} data-ui-theme="default" data-esports-top-navigation data-color-mode={studioColorMode} data-studio-theme="global" data-nav-tone="dark" data-layout={layout} data-studio-editing={hasOpenEvent} data-studio-workbench>
    <div className={s.layout}>
      <EsportsAccentBackground/>
      <div ref={setPortalContainer} data-esports-scroll-theme="" data-studio-body className={s.body}>
        <EsportsScrollbarTheme accent={accent} colorMode={studioColorMode}/>
        <div className={s.pinnedBars}>
          <header ref={topRef} className={workbench.header}>
            <div className={[rail.primaryBar,workbench.masthead].join(" ")}>
              <div className={rail.headerIdentity}>
                <Link className={rail.brand} href="/admin/esports" aria-label="INFIRALS Esports Studio" onClick={event => {
                  if (!canLeaveWorkspace()) event.preventDefault();
                }}>
                  <span className={rail.brandStamp}><BrandLogo decorative/></span>
                  <span className={[rail.brandWord,workbench.studioWord].join(" ")}>INFIRALS<small>ESPORTS STUDIO</small></span>
                </Link>
                <h1 className={s.srOnly}>Esports Studio</h1>
                <nav className={rail.utilityLinks} aria-label="INFIRALS links">
                  <Link className={rail.utilityLink} href="/esports" aria-label="Public Esports" title="Public Esports" onClick={event => {
                    if (!canLeaveWorkspace()) event.preventDefault();
                  }}><ArrowUpRightIcon size={17} aria-hidden="true"/></Link>
                </nav>
                <div className={workbench.clock}><EsportsLocalClock/></div>
              </div>
              <div className={workbench.headActions}>
                {readOnly && <span className={workbench.previewMode}>Read-only preview</span>}
                {ready && access.role && <div className={workbench.workspaceControl}><WorkspaceSwitcher role={access.role} current="/admin/esports" mode={studioColorMode} allowNavigation={canLeaveWorkspace}/></div>}
                <div className={[s.accountZone,workbench.account].join(" ")}><EsportsAccountControls accent={accent} colorMode={studioColorMode} onColorModeChange={setColorMode}
                  accentControl={<EsportsAccentControl accent={accent} onChange={setAccent}/>}/></div>
              </div>
            </div>
            {ready && <div className={[rail.secondaryBar,workbench.navigation].join(" ")}>
              <nav className={[rail.gameNavigation,workbench.games].join(" ")} aria-label="Studio games">
                <div className={rail.gameBar}>
                  {workspace === "events" && <button type="button" aria-pressed={!hasOpenEvent && !deskGame} onClick={() => selectGame(null)}>All games</button>}
                  {esportsPlatforms.map(platform => {
                    const games = selectableGames.filter(game => platform.games.includes(game.id));
                    return games.length > 0 && <div className={rail.gameGroup} key={platform.label}>
                      <span className={rail.platformLabel}>{platform.label}</span>
                      {games.map(game => <button type="button" key={game.id}
                        aria-pressed={workspace !== "deleted" && (workspace === "events" && !hasOpenEvent ? deskGame === game.id : activeGame === game.id)}
                        onClick={() => selectGame(game.id)}>{game.label}</button>)}
                    </div>;
                  })}
                </div>
              </nav>
              <nav className={[rail.hubShortcuts,workbench.areas].join(" ")} aria-label="Studio areas">
                {stations.filter(area => area.id === "events" || manager && (area.id !== "settings" || sharedCreation)).map(area => <button className={studioNav.control} type="button" key={area.id}
                  aria-current={workspace === area.id ? "page" : undefined} onClick={() => changeWorkspace(area.id)}
                ><area.icon size={15} aria-hidden="true"/>{area.label}</button>)}
                {owner && <Link className={studioNav.control} href="/admin/esports/deleted-events" aria-current={workspace === "deleted" ? "page" : undefined}
                  onClick={event => { if (!canLeaveWorkspace()) event.preventDefault(); }}><TrashIcon size={15} aria-hidden="true"/>Deleted events</Link>}
              </nav>
            </div>}
          </header>

          {ready && workspace === "news" && manager && <div ref={setNewsChrome} className={s.newsChrome}/>}
          {ready && workspace === "events" && hasOpenEvent && <div ref={setEventBars} className={s.eventBars} data-studio-event-bars="">
            {editingEvent && <StudioEventCommand game={d.event.game} name={d.event.name} status={status}
              attention={editor.dirty || editor.conflict || editor.errors.length > 0} onBack={() => changeWorkspace("events")} actions={<>
                <button type="button" className={studioNav.control} disabled={readOnly || Boolean(editor.busy) || (!editor.dirty && !!editor.record?.revision)} onClick={() => void editor.perform("save")}>
                  <FloppyDiskIcon size={16} aria-hidden="true"/>{editor.busy === "save" ? "Saving…" : "Save draft"}
                </button>
                <button type="button" className={studioNav.control} aria-pressed={websitePreview}
                  onClick={() => setWebsitePreview(true)}><EyeIcon size={16} aria-hidden="true"/>Preview</button>
                {review
                  ? <button type="button" className={studioNav.control} onClick={closeReview}>Close review</button>
                  : canPublish && <button type="button" className={studioNav.control} data-emphasis="primary"
                      disabled={readOnly || Boolean(editor.busy)} onClick={() => void publish()}>Publish</button>}
                {moreActions}
              </>}/>}
            {editingEvent && <StudioEventNavigation backToTop section={section} busy={Boolean(editor.busy)}
              sectionIds={sections.filter(item => item.id !== "access" || owner).map(item => item.id)} onChange={navigate}/>}
          </div>}
        </div>

        <main id="main" className={[s.main,workbench.main].join(" ")} tabIndex={-1}>
          {!ready && <section className={s.accessGate}><ShieldCheckIcon size={38} aria-hidden="true"/><h2>Esports Studio</h2><Link className={s.buttonLink} href="/auth?returnTo=%2Fadmin%2Fesports"><SignInIcon size={17} aria-hidden="true"/>Sign in</Link></section>}
          {ready && workspace === "deleted" && <StudioDeletedEvents container={portalContainer} events={access.deleted??[]} now={effectiveNow}
            busy={eventDeleting} readOnly={readOnly} onForceDelete={event=>eventAction(event.id,event.revision,false,true)}
            onRestore={event=>eventAction(event.id,event.revision,true)}/>}
          {ready && workspace === "news" && manager && <StudioNewsroom chromeContainer={newsChrome} key={activeGame} game={activeGame} events={editor.records.filter(record=>record.revision>0).map(record=>record.draft)} canDelete={owner} canEditCategories={managesAllGames(access.role)} container={portalContainer} onDirty={setNewsDirty}/>}
          {ready && workspace === "rankings" && manager && <StudioRankings key={activeGame} game={activeGame} container={portalContainer} onDirty={setNewsDirty}/>}
          {ready && workspace === "settings" && sharedCreation && manager && <StudioGameSettings key={activeGame} game={activeGame} readOnly={readOnly} onDirty={setNewsDirty}/>}
          {ready && workspace === "events" && competitionEvent && <StudioCompetitionEditor key={competitionEvent.id}
            event={competitionEvent} onBack={() => changeWorkspace("events")} onDirty={setNewsDirty} onUpdated={updateCompetitionEvent}
            chrome={eventBars} container={portalContainer} owner={owner} readOnly={readOnly} now={effectiveNow} canWriteArticles={canEditArticles(access.role)}
            canPublish={canPublish} members={access.members}/>}
          {ready && workspace === "events" && !hasOpenEvent && <StudioEventLibrary
            key={deskGame ?? "all"} entries={directory.entries} game={deskGame} busy={Boolean(editor.busy)} readOnly={readOnly}
            remote={Boolean(initialDirectory)} initialPage={!directoryVisited && deskGame === (initialGame??null) ? initialDirectory : undefined}
            onOpen={loadEvent} onCreate={(sharedCreation ? sharedGame : createGame) ? openCreate : undefined} partial={directoryPartial}
          />}
          {ready && editingEvent && <div className={[s.split,workbench.editor].join(" ")}>
            <StudioEditorSection key={d.event.id + "-" + cancelVersion} id="studio-editor-section"
              className={s.editorColumn} title={sectionInfo.label} tone={sectionInfo.tone}
              actions={section !== "points" && section !== "access" && <>
                  {["matches","broadcasts","teams","awards","event"].includes(section) &&
                    <StudioImportButton document={d} kinds={section==="matches"?["matches","players"]:section==="broadcasts"?["broadcasts"]:section==="teams"?["teams"]:section==="awards"?["awards"]:["event"]} container={portalContainer} edit={editor.edit}/>}
                <StudioEditorButton disabled={!editor.dirty || Boolean(editor.busy)} onClick={cancelSection}>Discard changes</StudioEditorButton>
              </>}>
              {section==="points"&&<StudioPointsTable document={d} now={effectiveNow} container={portalContainer} archiveStandings={archiveStandings[d.event.id]} onEditMatches={()=>navigate("matches")}/>}
              {section==="statistics"&&<StudioStatistics document={d} onEditMatches={()=>navigate("matches")} documents={[...editor.documents.filter(v=>v.event.id!==d.event.id),d]} sources={teamSources} game={d.event.game}/>}
              {section==="matches"&&<StudioMatches document={d} edit={editor.edit} container={portalContainer} onSelectMatch={setMatchId}/>}
              {section==="live"&&<StudioLiveFeed document={d} record={editor.record} edit={editor.edit} now={effectiveNow} showPreview={!review}/>}
              {section==="event"&&<><StudioEventSummary document={d}/><StudioEventEditor key={d.event.id} document={d} edit={editor.edit}/></>}
              {section==="teams"&&<StudioTeams key={d.event.id} draft={d} edit={editor.edit} container={portalContainer} sources={[...editor.documents.map(doc=>({id:doc.event.id,name:doc.event.name,game:doc.event.game,endsOn:doc.event.endsOn,teams:doc.event.archive!.teams,artwork:doc.artwork})),...teamSources.filter(source=>!editor.documents.some(doc=>doc.event.id===source.id))]}/>}
              {section==="broadcasts"&&<StudioBroadcastEditor key={d.event.id} document={d} edit={editor.edit} container={portalContainer}/>}
              {section==="awards"&&<StudioAwardsEditor document={d} edit={editor.edit}/>}
              {section==="coverage"&&<StudioNativeCoverage event={d.event} locked={readOnly||Boolean(editor.busy)} published={Boolean(editor.record?.published)}
                canWriteArticles={canEditArticles(access.role)} onChange={links=>editor.edit(v=>{v.event.articleLinks=links;})}/>}
              {section==="history"&&<StudioVersionHistory disabled={readOnly||Boolean(editor.busy)||editor.dirty}
                versions={(editor.record?.history??[]).map(row=>({id:row.revision,title:"Revision "+row.revision,action:row.action,date:row.at,label:eventImportTime(row.at),note:row.note}))}
                onRefresh={()=>void editor.reload()} onRestore={async revision=>{
                  try {
                    const response=await fetch("/api/admin/esports?event="+encodeURIComponent(d.event.id)+"&revision="+revision,{cache:"no-store"});
                    const result=await response.json();
                    if(!response.ok)throw new Error(result.error);
                    editor.edit(v=>Object.assign(v,result.document));
                    editor.setMessage("Revision "+revision+" restored as a draft.");
                  } catch(error) {
                    editor.setErrors([error instanceof Error?error.message:"Could not restore version."]);
                  }
                }}/>}
              {section==="access"&&owner&&<StudioEventAccess game={d.event.game} eventName={d.event.name} canLeave={canLeaveWorkspace}/>}
            </StudioEditorSection>
            {layout==="split"&&<StudioPreview key={d.event.id} document={d} record={editor.record} matchId={match?.id??""} section={section} now={effectiveNow} focus="match" review={review} onCloseReview={closeReview} onClosePreview={()=>setLayout("editor")} onPublish={()=>void publish()} onNoteChange={note=>editor.edit(v=>{v.note=note;})} publishing={Boolean(editor.busy)}/>}
          </div>}
        </main>
      </div>
      {d&&websitePreview&&<StudioWebsitePreview draft={d} now={effectiveNow} section={section} container={portalContainer} onClose={()=>setWebsitePreview(false)}/>}
      {d&&deleteEventOpen&&<StudioDialog destructive title="Delete event?" container={portalContainer} onClose={()=>setDeleteEventOpen(false)} applyLabel="Delete event" disabled={eventDeleting} onApply={()=>void eventAction(d.event.id,editor.record?.revision??0)}><p>Move “{d.event.name}” and all its stages, matches and results to Deleted events? It will be hidden from the local esports preview, including published versions.</p><p>Restore it from Deleted events within 28 days. After that, saved event data and history are permanently removed. Shared images remain stored. Unsaved edits will not be kept.</p></StudioDialog>}
      {d&&createChoice&&<StudioDialog title="Create event" container={portalContainer} onClose={()=>setCreateChoice(false)}><div className={s.stageCards}><button type="button" onClick={()=>{setCreateChoice(false);setNewOpen(true);}}>Create manually</button><button type="button" onClick={()=>{setCreateChoice(false);setWholeMode("create");}}>Create by script</button></div></StudioDialog>}
      {d&&wholeMode&&<StudioWholeEvent base={d} mode={wholeMode} knownIds={directory.entries.map(event=>event.id)} container={portalContainer} onClose={()=>setWholeMode(null)} onApply={async next=>{if(wholeMode==="create")return createEvent(next);editor.edit(v=>Object.assign(v,next));return true;}}/>}
      {newOpen && sharedCreation && sharedGame && <StudioCreateCompetition games={sharedGames} initialGame={sharedGame} container={portalContainer}
        onClose={() => setNewOpen(false)} onCreated={openCreatedCompetition}/>}
      {newOpen && !sharedCreation && <StudioNewEvent open onOpenChange={setNewOpen} game={createGame??"bgmi"} container={portalContainer} templates={editor.documents} allowedGames={createGames} onCreate={createEvent}/>}
      {editor.pendingId && <StudioDialog title="Save changes before switching events?" compact container={portalContainer}
        onClose={() => editor.setPendingId(null)} cancelLabel="Keep editing" applyLabel="Save & switch"
        disabled={Boolean(editor.busy) || readOnly} onApply={async () => { if (!editor.dirty || await editor.perform("save")) switchPending(); }}
        footerActions={<StudioEditorButton disabled={Boolean(editor.busy)} onClick={() => switchPending(true)}>Discard changes</StudioEditorButton>}>
        <p>Save this draft before opening another event.</p>
      </StudioDialog>}
    </div>
  </div>;
}
