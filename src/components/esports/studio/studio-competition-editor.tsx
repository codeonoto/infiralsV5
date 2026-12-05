"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { DotsThreeIcon, EyeIcon, FloppyDiskIcon, TrashIcon } from "@phosphor-icons/react";
import type { EventNewsEntry } from "@/lib/esports/types";
import type { Competition, CompetitionTeam, CompetitionHistory, ImportedEventRecord } from "@/lib/esports/competition";
import type { GameDisplaySettings } from "@/lib/esports/game-display";
import type { StudioEventEntry } from "@/lib/esports/studio-events-directory";
import { esportsHref } from "@/lib/esports/section-navigation";
import { applyCompetitionScoring } from "@/lib/esports/competition-scoring.mjs";
import { competitionPublishIssues } from "@/lib/esports/competition-publication.mjs";
import { studioChangeFields } from "@/lib/esports/studio-event-changes";
import { replaceStudioArtwork, type StudioArtwork } from "@/lib/esports/studio-artwork";
import { setCompetitionStatus } from "@/lib/esports/automation-lifecycle.mjs";
import { CompetitionRecordView } from "../competition-record";
import { EsportsContentSkeleton } from "../esports-content-skeleton";
import { PrizeCurrencyProvider } from "../prize-currency";
import { CompetitionAwards, CompetitionBroadcasts, CompetitionLiveControls, CompetitionStatistics } from "./studio-competition-sections";
import { StudioEventAccess, StudioEventCommand, StudioEventNavigation, studioEventSections, type StudioEventSection } from "./studio-event-chrome";
import { PilotMatchScores, PilotStandings } from "./studio-pilot-results";
import { CompetitionTeams } from "./studio-competition-teams";
import { StudioCompetitionDetails } from "./studio-competition-details";
import { StudioEditorButton, StudioEditorCard, StudioEditorDetails, StudioEditorNotice, StudioEditorSection } from "./studio-editor-ui";
import { StudioVersionHistory } from "./studio-version-history";
import { StudioArchivedHistory } from "./studio-archived-history";
import { StudioArticleCoverage } from "./studio-article-coverage";
import { StudioDialog } from "./studio-dialog";
import { StudioChangeReview } from "./studio-change-review";
import { useStudioDraftRecovery } from "./use-studio-draft-recovery";
import { downloadStudioFile } from "./studio-match-editor";
import { eventArticleNews, type CoverageArticle } from "@/lib/esports/article-coverage-model";
import a from "./studio-competition-editor.module.css";
import workbench from "./studio-workbench.module.css";
import nav from "./studio-navigation-control.module.css";
import s from "./studio.module.css";

const time = (value: string | null) => value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) + " IST" : "Not checked yet";
const endpoint = "/api/admin/esports/imported-events";
type DeferredStatistics = Pick<Competition, "statistics" | "teamStatistics">;

function changedSections(before: Competition, draft: Competition) {
  return studioEventSections.filter(section => {
    const fields = studioChangeFields[section.id as keyof typeof studioChangeFields];
    return fields && fields.some(key => before[key] !== draft[key] && JSON.stringify(before[key]) !== JSON.stringify(draft[key]));
  });
}
function hasIncompleteNumbers(document: Competition) {
  const invalid = (value: number | null | undefined) => typeof value === "number" && !Number.isFinite(value);
  return document.brMatches.some(match => match.results.some(row => [row.placement, row.eliminations, row.points].some(invalid))) ||
    document.standings.some(board => board.rows.some(row => [row.rank, row.played, row.wins, row.eliminations, row.placementPoints, row.bonusPoints, row.points].some(invalid)));
}

export function StudioCompetitionEditor({ event, onBack, onDirty, onUpdated, readOnly, chrome, container, owner, now, canWriteArticles, canPublish, members }: {
  event: StudioEventEntry; onBack: () => void; onDirty: (dirty: boolean) => void;
  onUpdated: (record: ImportedEventRecord) => void; readOnly: boolean; chrome: HTMLDivElement | null;
  container: HTMLElement | null; owner: boolean; now: number; canWriteArticles: boolean; canPublish: boolean;
  members: { id: string; label?: string }[];
}) {
  const { game, id } = event;
  const router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [editing, setEditing] = useState<ImportedEventRecord | null>(null), [document, setDocument] = useState<Competition | null>(null);
  const [dirty, setDirty] = useState(false), [showPreview, setShowPreview] = useState(false);
  const [recoveryScope, setRecoveryScope] = useState<string>();
  const [sourceReferences, setSourceReferences] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [trashError, setTrashError] = useState("");
  const [compare, setCompare] = useState<{ kind: "history" | "publish"; id: number | null; document?: Competition | null; error?: string } | null>(null);
  const [history, setHistory] = useState<CompetitionHistory[]>([]);
  const [historyPage, setHistoryPage] = useState<{ key: string; history: CompetitionHistory[]; next: number | null; error?: string } | null>(null);
  const [historyCursor, setHistoryCursor] = useState<{ revision: number; before: number } | null>(null);
  const [news, setNews] = useState<EventNewsEntry[]>([]);
  const [coverage, setCoverage] = useState<EventNewsEntry[]>([]);
  const [display, setDisplay] = useState<GameDisplaySettings>();
  const [articles, setArticles] = useState<CoverageArticle[] | null>(null);
  const [articleError, setArticleError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [articleAttempt, setArticleAttempt] = useState(0);
  const [statisticsRead, setStatisticsRead] = useState<{ revision: number; data?: DeferredStatistics; error?: string } | null>(null);
  const [statisticsRetry, setStatisticsRetry] = useState(0);
  const [loadScorecardStats, setLoadScorecardStats] = useState(false);
  const [selectedPane, setPane] = useState<StudioEventSection | null>(null);
  const pane = selectedPane ?? (editing?.shared ? "matches" : "event");
  const [liveClock, setLiveClock] = useState(now);
  const liveNow = Math.max(liveClock, now);
  const actionPending = useRef(false);
  const reviewRequest = useRef(0);
  const recovery = useStudioDraftRecovery(recoveryScope && !readOnly ? `${recoveryScope}:${game}:${id}` : undefined,
    editing?.revision, document, null, dirty);
  useEffect(() => {
    if (pane !== "live") return;
    const timer = window.setInterval(() => setLiveClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [pane]);
  useEffect(() => { onDirty(dirty || busy); return () => onDirty(false); }, [dirty, busy, onDirty]);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const detail = await fetch(`${endpoint}?view=workbench&game=${game}&id=${encodeURIComponent(id)}`, { signal: controller.signal, cache: "no-store" });
      const selected = await detail.json();
      if (!detail.ok) throw Error(selected.error);
      if (controller.signal.aborted) return;
      setRecoveryScope(selected.recoveryScope);
      setEditing(selected.record); setDocument(selected.record.draft); setHistory(selected.history); setNews(selected.news ?? []); setCoverage(selected.coverage ?? []); setDisplay(selected.display);
    };
    void load().catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [game, id, loadAttempt]);
  const historyRevision = editing?.shared ? editing.revision : null;
  const historyBefore = historyCursor?.revision === historyRevision ? historyCursor?.before : undefined;
  const historyKey = `${id}:${historyRevision}:${editing?.publishedRevision}:${historyBefore ?? "latest"}`;
  const requestedHistory = historyPage?.key === historyKey ? historyPage : null;
  useEffect(() => {
    if (pane !== "history" || historyRevision === null || requestedHistory) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ view: "history", id, game });
    if (historyBefore) query.set("before", String(historyBefore));
    void fetch(`${endpoint}?${query}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const page = await response.json();
      if (!response.ok) throw Error(page.error);
      if (!controller.signal.aborted) setHistoryPage({ key: historyKey, ...page });
    }).catch(error => {
      if (!controller.signal.aborted) setHistoryPage({ key: historyKey, history: [], next: null, error: error.message });
    });
    return () => controller.abort();
  }, [pane, historyRevision, historyBefore, historyKey, requestedHistory, id, game]);
  useEffect(() => {
    if (pane !== "coverage" || articles) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(endpoint + "?articles=1", { signal: controller.signal, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw Error(result.error);
        setArticles(result.articles);
        setArticleError("");
      } catch (reason) {
        if (!controller.signal.aborted) setArticleError(reason instanceof Error ? reason.message : "Published articles could not load.");
      }
    })();
    return () => controller.abort();
  }, [pane, articles, articleAttempt]);
  const deferredRevision = editing?.statisticsDeferred ? editing.revision : null;
  const needStatistics = pane === "statistics" || showPreview || !!compare ||
    pane === "event" && sourceReferences || pane === "matches" && loadScorecardStats;
  const statisticsCached = statisticsRead?.revision === deferredRevision && !!statisticsRead.data;
  useEffect(() => {
    if (!needStatistics || deferredRevision === null || statisticsCached) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const url = `${endpoint}?view=statistics&game=${game}&id=${encodeURIComponent(id)}&revision=${deferredRevision}`;
        const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!controller.signal.aborted) setStatisticsRead({ revision: deferredRevision, data: {
          ...(Array.isArray(result.statistics) ? { statistics: result.statistics } : {}),
          ...(Array.isArray(result.teamStatistics) ? { teamStatistics: result.teamStatistics } : {}),
        }});
      } catch (error) {
        if (!controller.signal.aborted) setStatisticsRead({ revision: deferredRevision,
          error: error instanceof Error ? error.message : "Could not load statistics." });
      }
    })();
    return () => controller.abort();
  }, [needStatistics, deferredRevision, game, id, statisticsRetry, statisticsCached]);
  const statistics = statisticsRead?.revision === deferredRevision ? statisticsRead : null;
  const statisticsReady = deferredRevision === null || !!statistics?.data;
  const analyticsFeedback = statistics?.error
    ? <StudioEditorNotice error>{statistics.error} <StudioEditorButton onClick={() => {
      setStatisticsRead(null); setStatisticsRetry(value => value + 1);
    }}>Retry</StudioEditorButton></StudioEditorNotice>
    : <EsportsContentSkeleton label="Loading event statistics" variant="table"/>;
  function applyDraft(next: Competition) { setDocument(next); setDirty(true); setError(""); }
  function open(record: ImportedEventRecord) {
    recovery.clear();
    setLoadScorecardStats(false);
    setEditing(record); setDocument(record.draft); setDirty(false); setError("");
  }
  async function action(body: object, success: string) {
    if (readOnly || actionPending.current) return;
    actionPending.current = true;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, deferHistory: editing?.shared === true }) }), result = await response.json();
      if (!response.ok) throw Error(result.error);
      open(result.record);
      setCompare(null);
      onUpdated(result.record);
      setHistory(result.history);
      setNews(result.news ?? []);
      setCoverage(result.coverage ?? []);
      setDisplay(result.display);
      setMessage(success);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not save the update.";
      if (compare?.kind === "publish") setCompare(current => current ? { ...current, error: message } : current);
      else setError(message);
    } finally { actionPending.current = false; setBusy(false); }
  }

  async function moveToTrash() {
    if (!editing?.shared || !owner || readOnly || dirty || recovery.copy || actionPending.current) return;
    actionPending.current = true;
    setBusy(true);
    setTrashError("");
    try {
      const response = await fetch("/api/admin/esports", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete-event", id, revision: editing.revision, publishedRevision: editing.publishedRevision ?? null }) });
      if (!response.ok) throw Error((await response.json()).error || "Could not move this event to Deleted events.");
      router.push("/admin/esports/deleted-events");
      router.refresh();
    } catch (error) {
      setTrashError(error instanceof Error ? error.message : "Could not move this event to Deleted events.");
      actionPending.current = false;
      setBusy(false);
    }
  }
  async function compareVersion(revision: number | null, kind: "history" | "publish") {
    const request = ++reviewRequest.current;
    setCompare({ id: revision, kind, ...(revision === null && { document: null }) });
    if (revision === null) return;
    try {
      const response = await fetch(`${endpoint}?view=revision&game=${game}&id=${encodeURIComponent(id)}&revision=${revision}`, { cache:"no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (reviewRequest.current === request) setCompare({ id: revision, kind, document: result.document });
    } catch (error) {
      if (reviewRequest.current === request) setCompare({ id: revision, kind, error: error instanceof Error ? error.message : "Could not compare this revision." });
    }
  }
  const deferredData = statistics?.data;
  const draft = document;
  function patch<K extends keyof Competition>(key: K, value: Competition[K]) {
    if (!draft) return;
    if (Object.is(draft[key], value)) return;
    const next = key === "status" ? setCompetitionStatus(draft, value as Competition["status"]) : { ...draft, [key]: value };
    if (key === "fixtures" && next.lifecycle?.matchControl && next.fixtures?.some(row => row.cancelled && row.id === next.lifecycle?.matchControl?.id)) {
      next.lifecycle = { ...next.lifecycle, matchControl: undefined };
      next.liveUntil = null;
    }
    applyDraft(key === "stages" || key === "brMatches" ? applyCompetitionScoring(next) : next);
  }
  function save(publish: boolean) {
    if (publish && !canPublish) return;
    if (!editing || !draft) { setError("The event draft could not be loaded."); return; }
    if (hasIncompleteNumbers(draft)) { setError("Complete the highlighted scores in Matches before saving."); return; }
    if (publish && editing.shared && publishIssues.length) {
      setError(publishIssues[0].message);
      setPane(publishIssues[0].section);
      return;
    }
    if (publish && editing.shared) { void compareVersion(editing.publishedRevision ?? null, "publish"); return; }
    void action({ action: publish ? "publish" : "save", id: editing.id, revision: editing.revision, document: draft,
      deferStatistics: editing.statisticsDeferred }, publish ? "Event published." : "Draft saved.");
  }
  const blocked = busy || dirty;
  const analyticsDraft = useMemo(() => draft && deferredData ? { ...deferredData, ...draft } : draft, [draft, deferredData]);
  const reviewedDraft = useMemo(() => compare?.kind === "publish" && analyticsDraft
    ? applyCompetitionScoring(analyticsDraft) : analyticsDraft, [compare?.kind, analyticsDraft]);
  const controlsLocked = readOnly || busy || !recovery.storeReady || !!recovery.copy;
  function saveTeam(team: CompetitionTeam, logo: string, artwork?: StudioArtwork) {
    if (!draft || controlsLocked) return;
    const teamLogos = { ...draft.media?.teamLogos };
    if (logo) teamLogos[team.id] = logo;
    else delete teamLogos[team.id];
    const teams = draft.teams.some(row => row.id === team.id) ? draft.teams.map(row => row.id === team.id ? team : row) : [...draft.teams, team];
    applyDraft({ ...draft, teams, media: { ...draft.media, teamLogos,
      editorArtwork: replaceStudioArtwork(draft.media?.editorArtwork, "team-" + team.id, artwork),
    } });
  }
  const section = studioEventSections.find(item => item.id === pane)!;
  const publishIssues = draft && editing?.shared ? competitionPublishIssues(draft) : [];
  const coverageChecks: { section: StudioEventSection; message: string }[] = [];
  if (draft && editing?.shared && (draft.status === "upcoming" || draft.status === "ongoing" || draft.status === "completed")) {
    if (!draft.stages.length) coverageChecks.push({section:"matches",message:"Stage format is missing."});
    else if (draft.status !== "completed" && !draft.fixtures?.some(row => !row.cancelled) && !draft.series.length)
      coverageChecks.push({section:"matches",message:"No match schedule has been added."});
    if (!draft.teams.some(team => team.roster.length)) coverageChecks.push({section:"teams",message:"No team rosters have been added."});
    if (!draft.broadcasts?.some(row => row.kind !== "trailer")) coverageChecks.push({section:"broadcasts",message:"No streams or replays have been added."});
    if (!draft.articleLinks?.length) coverageChecks.push({section:"coverage",message:"No Article Room coverage is linked."});
  }
  const changed = useMemo(() => dirty && editing && draft ? changedSections(
    { ...deferredData, ...editing.draft }, { ...deferredData, ...draft },
  ) : [], [dirty, editing, draft, deferredData]);
  const sectionIds = studioEventSections.filter(item => (editing?.shared || item.id === "event" || item.id === "broadcasts" || item.id === "history" || item.id === "access")
    && (item.id !== "points" || draft?.format === "battle-royale")
    && (item.id !== "access" || owner)).map(item => item.id);
  const status = busy ? "Updating…" : error || !editing ? (error ? "Needs attention" : "Loading event…") : dirty ? "Unsaved changes" :
    editing.published && (!editing.shared || editing.revision === editing.publishedRevision) ? "Published" : "Draft saved";
  const previewNews = draft && showPreview ? [...news.map(entry => ({ ...entry, eventName: draft.name })),
    ...(articles ? eventArticleNews(draft, articles) : coverage.filter(item => draft.articleLinks?.some(link => item.id === "article:" + link.id))),
  ] : [];
  const bars = <>
    <StudioEventCommand game={game} name={draft?.name || editing?.draft.name || event.name}
      status={status} attention={dirty || !!error} onBack={onBack} busy={busy} actions={editing && <>
        <button type="button" className={nav.control} disabled={controlsLocked || !draft || !dirty} onClick={() => save(false)}><FloppyDiskIcon size={16} aria-hidden="true"/>Save draft</button>
        <button type="button" className={nav.control} disabled={!draft} aria-pressed={showPreview} onClick={() => setShowPreview(value => !value)}><EyeIcon size={16} aria-hidden="true"/>{showPreview ? "Close preview" : "Preview"}</button>
        {canPublish && <button type="button" className={nav.control} data-emphasis="primary" disabled={controlsLocked || !draft || (editing.shared && !dirty && editing.revision === editing.publishedRevision)} onClick={() => save(true)}>Publish</button>}
        {owner && editing.shared && !readOnly && <details className={s.moreActions}>
          <summary className={nav.control} data-icon-only="true" aria-label="More event actions"><DotsThreeIcon size={22} aria-hidden="true"/></summary>
          <div><button type="button" disabled={controlsLocked} onClick={() => { setTrashError(""); setConfirmTrash(true); }}>
            <TrashIcon size={16} aria-hidden="true"/>Move to Trash
          </button></div>
        </details>}
      </>}/>
    {editing && <StudioEventNavigation backToTop section={pane} sectionIds={sectionIds} busy={busy} onChange={setPane}/>}
  </>;

  return <>
    {chrome ? createPortal(bars, chrome) : bars}
    <div className={workbench.editor}>
    {error && <StudioEditorNotice error>{error} {!editing && <StudioEditorButton onClick={() => {
      setError(""); setLoadAttempt(attempt => attempt + 1);
    }}>Retry</StudioEditorButton>}</StudioEditorNotice>}
    {!editing && !error && <EsportsContentSkeleton label="Loading event details"/>}
    {message && <StudioEditorNotice>{message}</StudioEditorNotice>}
    {recovery.error && <StudioEditorNotice error>{recovery.error}</StudioEditorNotice>}
    {recovery.copy && editing && <StudioEditorCard title="Unsaved draft found" actions={<>
      {recovery.copy.baseRevision === editing.revision && recovery.copy.rawJson === null && <StudioEditorButton emphasis="primary" onClick={() => {
        const copy = recovery.copy;
        if (!copy) return;
        applyDraft(copy.draft); recovery.accept();
      }}>Recover draft</StudioEditorButton>}
      <StudioEditorButton onClick={() => {
        const copy = recovery.copy;
        if (copy) downloadStudioFile(`${id}-recovered-draft.json`, copy.rawJson ?? JSON.stringify(copy.draft, null, 2), "application/json");
      }}>Download recovery</StudioEditorButton>
      <StudioEditorButton onClick={recovery.clear}>Discard recovery</StudioEditorButton>
    </>}>
      <p>Browser copy from {time(recovery.copy.savedAt)}.</p>
      {recovery.copy.rawJson !== null && <p>Download this older JSON draft to retrieve its edits.</p>}
      {recovery.copy.baseRevision !== editing.revision && <p>Studio has a newer saved revision. Download the recovery copy to retrieve your earlier edits.</p>}
    </StudioEditorCard>}
    {editing && <StudioEditorSection id="studio-editor-section" title={section.label} className={a.editor} tone={section.tone}
      actions={pane !== "access" && (
        <StudioEditorButton disabled={controlsLocked || !dirty} onClick={() => open(editing)}>Discard changes</StudioEditorButton>
      )}>
      {(dirty || editing.revision !== editing.publishedRevision) && publishIssues.length > 0 && <StudioEditorCard title="Before publishing">
        {publishIssues.map(issue => <div key={issue.message} className={a.readinessRow}>
          <p>{issue.message}</p>
          <StudioEditorButton onClick={() => setPane(issue.section)}>
            Open {issue.section === "matches" ? "Matches" : "Event details"}
          </StudioEditorButton>
        </div>)}
      </StudioEditorCard>}
      {pane === "event" && coverageChecks.length > 0 && <StudioEditorDetails title="Coverage checklist">
        <p>Add these details when confirmed. You can publish without them.</p>
        {coverageChecks.map(check => <div className={a.readinessRow} key={check.section}><p>{check.message}</p>
          <StudioEditorButton onClick={() => setPane(check.section)}>{studioEventSections.find(item => item.id === check.section)?.label}</StudioEditorButton>
        </div>)}
      </StudioEditorDetails>}
      {changed.length > 0 && <StudioEditorDetails title="Unsaved sections">
        <div className={a.statsActions}>{changed.map(item => <StudioEditorButton key={item.id} onClick={() => setPane(item.id)}>{item.label}</StudioEditorButton>)}</div>
      </StudioEditorDetails>}
      {pane === "event" && draft && <StudioCompetitionDetails event={draft} change={patch} locked={controlsLocked} container={container}
        onPrizeChange={(prizePool, prizeBreakdown) => applyDraft({ ...draft, prizePool, prizeBreakdown })}
        sourceEditor={{ event: analyticsDraft ?? draft, referencesReady: statisticsReady, loadReferences: () => setSourceReferences(true),
          feedback: analyticsFeedback, onChange: applyDraft }}
        publication={editing.published && <StudioEditorCard title="Publication" actions={<>
          <a className={nav.control} href={esportsHref(game, `events/${editing.id}`)} target="_blank" rel="noopener noreferrer">Open public event</a>
          {canPublish && <StudioEditorButton emphasis="danger" disabled={readOnly || blocked} onClick={() => setConfirmUnpublish(true)}>Unpublish event</StudioEditorButton>}
        </>}><p>{editing.publishedRevision ? `Published revision ${editing.publishedRevision}` : "Public event available."}</p></StudioEditorCard>}
      />}
      {draft && pane === "matches" && <>
        <PilotMatchScores event={analyticsDraft ?? draft} change={patch} busy={controlsLocked} container={container} gamePresets={editing.shared}
          onImport={editing.shared ? applyDraft : undefined}
          playerStats={editing.shared && draft.format === "battle-royale" ? {
            ready: statisticsReady || draft.statistics !== undefined,
            feedback: analyticsFeedback,
            load: () => setLoadScorecardStats(true),
            apply: next => applyDraft(applyCompetitionScoring({ ...draft, brMatches: next.brMatches, statistics: next.statistics })),
          } : undefined}/>
        {Boolean(draft.importReceipts?.length) && <StudioEditorDetails title="Imported source reports">
          {draft.importReceipts?.toReversed().map(item => <div key={`${item.sourceUrl}:${item.reference}`} className={a.sourceRow}>
            <div><strong>{item.reference}</strong><small>{time(item.checkedAt)} · {item.matches} {item.matches === 1 ? "match" : "matches"}</small></div>
            <a href={item.sourceUrl} target="_blank" rel="noreferrer" className={nav.control}>Open source</a>
          </div>)}
        </StudioEditorDetails>}
      </>}
      {draft && pane === "broadcasts" && <CompetitionBroadcasts event={draft} change={patch} locked={controlsLocked} container={container}/>}
      {draft && pane === "live" && <CompetitionLiveControls event={draft} change={patch} locked={controlsLocked} now={liveNow}
        checkedAt={editing.checkedAt} onEditBroadcasts={() => setPane("broadcasts")} onEditMatches={() => setPane("matches")}/>}
      {draft && pane === "teams" && <CompetitionTeams event={draft} container={container} busy={controlsLocked} onApply={saveTeam}/>}
      {draft && pane === "points" && <PilotStandings event={draft} change={patch} container={container} locked={controlsLocked}
        onEditMatches={() => setPane("matches")}/>}
      {draft && pane === "awards" && <CompetitionAwards event={draft} change={patch} locked={controlsLocked} container={container}/>}
      {analyticsDraft && pane === "statistics" && (statisticsReady
        ? <CompetitionStatistics event={analyticsDraft} onEditMatches={() => setPane("matches")}/> : analyticsFeedback)}
      {draft && pane === "coverage" && <>
        {articleError ? <StudioEditorNotice error>{articleError} <StudioEditorButton onClick={() => {
          setArticleError(""); setArticleAttempt(attempt => attempt + 1);
        }}>Retry</StudioEditorButton></StudioEditorNotice> :
          <StudioArticleCoverage event={draft} articles={articles} current={coverage} published={editing.published}
            locked={controlsLocked} canWriteArticles={canWriteArticles} onChange={links => patch("articleLinks", links)}/>}
        {news.length > 0 && <StudioEditorDetails title={`Event updates · ${news.length}`}>
          {news.map(update => <div key={update.id} className={a.sourceRow}>
            <div><strong>{update.title}</strong><small>{update.publishedOn} · {update.category}</small></div>
            {update.articlePath && <a className={nav.control} href={update.articlePath} target="_blank" rel="noopener noreferrer">Open article</a>}
          </div>)}
        </StudioEditorDetails>}
      </>}
      {pane === "history" && (editing.shared && !requestedHistory ? <EsportsContentSkeleton label="Loading version history" variant="table"/> :
        requestedHistory?.error ? <StudioEditorNotice error>{requestedHistory.error} <StudioEditorButton onClick={() => setHistoryPage(null)}>Retry</StudioEditorButton></StudioEditorNotice> :
        <StudioVersionHistory disabled={readOnly || blocked}
        versions={(editing.shared ? requestedHistory?.history ?? [] : history).map(row => ({ id:row.id, title:editing.shared ? "Revision " + row.id : "Saved version " + row.id,
          action:row.action, note:row.note, date:row.at, label:time(row.at), editor:members.find(member => member.id === row.actor && member.label !== member.id)?.label }))}
        onLatest={historyBefore ? () => setHistoryCursor(null) : undefined}
        onOlder={requestedHistory?.next ? () => setHistoryCursor({ revision: editing.revision, before: requestedHistory.next! }) : undefined}
        onCompare={editing.shared ? revision => void compareVersion(revision, "history") : undefined}
        onRestore={historyId => void action({ action:"restore", id:editing.id, revision:editing.revision, historyId }, "Revision restored as a draft.")}/>)}
      {pane === "history" && editing.shared && <StudioArchivedHistory event={editing}/>}
      {pane === "access" && owner && <StudioEventAccess game={game} eventName={draft?.name ?? event.name} canLeave={() => !blocked}/>}
      {showPreview && analyticsDraft && <StudioDialog title="Viewer preview" wide container={container} onClose={() => setShowPreview(false)} cancelLabel="Close preview">
        {statisticsReady ? <div className={s.viewerContent}><PrizeCurrencyProvider><CompetitionRecordView key={editing.id} event={analyticsDraft} checkedAt={editing.checkedAt}
          news={previewNews} preview sharedLayout={editing.shared} display={display}/></PrizeCurrencyProvider></div> : analyticsFeedback}
      </StudioDialog>}
      {confirmTrash && <StudioDialog title="Move event to Trash?" compact destructive container={container} disabled={busy || dirty}
        onClose={() => { if (!actionPending.current) setConfirmTrash(false); }} applyLabel={busy ? "Moving event…" : "Move to Trash"}
        onApply={() => void moveToTrash()}>
        <p>“{editing.draft.name}” will move to Deleted events. Its saved draft, scores and version history will be kept.</p>
        {editing.published && <p>The public event page will be taken offline. Restoring brings it back to Studio as a draft.</p>}
        {dirty && <StudioEditorNotice error>Save or discard your changes before moving this event.</StudioEditorNotice>}
        {trashError && <StudioEditorNotice error>{trashError}</StudioEditorNotice>}
      </StudioDialog>}
      {confirmUnpublish && <StudioDialog title="Unpublish event?" compact destructive container={container} disabled={busy}
        onClose={() => setConfirmUnpublish(false)} applyLabel="Unpublish event" onApply={() => {
          setConfirmUnpublish(false);
          void action({ action: "unpublish", id: editing.id, revision: editing.revision }, "Event unpublished. The draft is available in Studio.");
        }}><p>The public event will be hidden. Its draft and history stay in Studio.</p></StudioDialog>}
      {compare && <StudioDialog title={compare.kind === "publish" ? "Review publication" : `Compare revision ${compare.id}`}
        wide container={container} onClose={() => { if (!busy) { reviewRequest.current++; setCompare(null); } }}
        disabled={controlsLocked || !statisticsReady || !reviewedDraft || compare.document === undefined || !!compare.error}
        applyLabel={busy ? "Publishing…" : "Publish event"} onApply={compare.kind === "publish" && canPublish ? () => {
          if (!reviewedDraft || !statisticsReady || compare.document === undefined || compare.error) return;
          void action({ action: "publish", id: editing.id, revision: editing.revision, reviewedPublishedRevision: compare.id,
            document: reviewedDraft, deferStatistics: editing.statisticsDeferred }, "Event published.");
        } : undefined}>
        {compare.error && <StudioEditorNotice error>{compare.error}</StudioEditorNotice>}
        {compare.document !== undefined && reviewedDraft && statisticsReady
          ? <StudioChangeReview before={compare.document} draft={reviewedDraft}
            beforeLabel={compare.id === null ? "First publication" : compare.kind === "publish" ? `Public revision ${compare.id}` : `Revision ${compare.id}`}
            afterLabel={compare.kind === "publish" ? "Will publish" : undefined}/>
          : compare.document !== undefined && !statisticsReady ? analyticsFeedback : !compare.error && <EsportsContentSkeleton label="Loading revision comparison"/>}
      </StudioDialog>}
    </StudioEditorSection>}
    </div>
  </>;
}
