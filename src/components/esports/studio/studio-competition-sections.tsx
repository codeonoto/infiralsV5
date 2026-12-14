"use client";

import { useMemo, useState } from "react";
import { ArrowUpRightIcon, BroadcastIcon, PencilSimpleIcon, PlayIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionAward } from "@/lib/esports/competition";
import { competitionLifecycle } from "@/lib/esports/automation-lifecycle.mjs";
import { competitionPlayerStageTotals, competitionPlayerStatistics } from "@/lib/esports/competition-overview";
import { competitionSourceOptions } from "@/lib/esports/competition-source-management";
import { readCompetitionPrize } from "@/lib/esports/competition-prizes";
import { competitionPayoutLabel } from "@/lib/esports/competition-listing";
import { competitionMetricLabel, competitionPlayerMetricColumns, competitionStatMatches, statMetricOptions } from "@/lib/esports/competition-stat-filters";
import { competitionStageBoards } from "@/lib/esports/competition-standings";
import { competitionAwardRecipient, competitionRoster } from "@/lib/esports/competition-roster";
import { broadcastEmbed } from "@/lib/esports/broadcast-embed";
import { esportsDateTimeInput, esportsIsoDay, formatEsportsDate, formatEsportsDateTime } from "@/lib/esports/date-time";
import { youtubeVideoId } from "@/lib/esports/youtube";
import { studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import { CompetitionLiveFeed } from "../competition-live-feed";
import { EsportsArtworkImage } from "../esports-artwork-image";
import { StudioDialog } from "./studio-dialog";
import { StudioImageField } from "./studio-image-field";
import { EsportsSelect } from "../esports-select";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorFacts, StudioEditorField, StudioEditorFields, StudioEditorNotice } from "./studio-editor-ui";
import navigation from "./studio-navigation-control.module.css";
import s from "./studio.module.css";
import styles from "./studio-competition-editor.module.css";
import { StudioStatsExplorer, type StudioStatRow } from "./studio-stats-explorer";
import { StudioPodiumArtwork } from "./studio-podium-artwork";

type Fields = <K extends keyof Competition>(field: K, value: Competition[K]) => void;
type SectionProps = { event: Competition; change: Fields; locked: boolean };
type Broadcast = NonNullable<Competition["broadcasts"]>[number];

export function CompetitionLiveControls({ event, change, locked, now, checkedAt, onEditBroadcasts, onEditMatches }: SectionProps & {
  now: number; checkedAt: string; onEditBroadcasts: () => void; onEditMatches: () => void;
}) {
  const [selectedMatch, setSelectedMatch] = useState("");
  const state = competitionLifecycle(event, new Date(now).toISOString());
  const ongoing = state.phase === "ongoing";
  const completed = state.phase === "completed";
  const canToggleFeed = ongoing || completed;
  const completedUntil = event.liveFeed?.completedUntil ?? null;
  const hasFutureCompletedUntil = Boolean(completedUntil && Number.isFinite(Date.parse(completedUntil)) && Date.parse(completedUntil) > now);
  const defaultCompletedUntil = `${esportsIsoDay(now + 4 * 86400000)}T23:59:59+05:30`;
  const enabled = ongoing ? event.liveFeed?.enabled !== false : completed && event.liveFeed?.enabled === true && hasFutureCompletedUntil;
  const badge = ongoing && enabled && event.liveFeed?.showLiveBadge !== false;
  const phase = { ongoing: "Ongoing", completed: "Completed", cancelled: "Cancelled", upcoming: "Upcoming", "schedule-ended": "Schedule ended" }[state.phase];
  const finished = new Set([...event.brMatches, ...(event.matchStandings ?? [])].map(match => match.id));
  const options = [
    ...(event.fixtures ?? []).filter(fixture => !fixture.cancelled && !finished.has(fixture.id)).map(fixture => ({
      id: fixture.id, stageId: fixture.stageId, label: fixture.label,
    })),
    ...event.series.filter(series => series.status !== "completed" && series.teamIds.every(Boolean) && series.bestOf).map(series => ({
      id: series.id, stageId: series.stageId,
      label: series.teamIds.map(id => event.teams.find(team => team.id === id)?.name).join(" vs "),
    })),
  ].filter(match => match.stageId === state.stageId);
  const liveMatch = state.matchState === "live";
  const match = options.find(match => match.id === (liveMatch ? state.activeMatchId : selectedMatch))
    ?? options.find(match => match.id === state.activeMatchId) ?? options[0];
  const canOperate = !locked && ongoing && match;
  function operate(state: NonNullable<NonNullable<Competition["lifecycle"]>["matchControl"]>["state"]) {
    if (!canOperate) return;
    change("lifecycle", { ...event.lifecycle, stageId: match.stageId, matchControl: { id: match.id, state, at: new Date(now).toISOString() } });
  }
  return <>
    <StudioEditorCard title="Live Feed controls" actions={<StudioEditorButton onClick={onEditBroadcasts}>Open Broadcasts<ArrowUpRightIcon size={16} aria-hidden="true"/></StudioEditorButton>}>
    <div className={styles.feedSettings}>
      <div className={styles.liveControls}><h5>Show on Live Feed</h5>
        <div className={s.feedToggle} role="group" aria-label="Show on Live Feed">
          <StudioEditorButton aria-pressed={enabled} disabled={locked || !canToggleFeed} onClick={() => {
            if (!enabled) change("liveFeed", completed
              ? { ...event.liveFeed, enabled: true, showLiveBadge: false, completedUntil: hasFutureCompletedUntil ? completedUntil : defaultCompletedUntil }
              : { ...event.liveFeed, enabled: true });
          }}>Show</StudioEditorButton>
          <StudioEditorButton aria-pressed={!enabled} disabled={locked || !canToggleFeed} onClick={() => {
            if (enabled) change("liveFeed", { enabled: false, showLiveBadge: false, ...(completed ? { completedUntil: null } : {}) });
          }}>Hide</StudioEditorButton>
        </div>
      </div>
      {completed && event.liveFeed?.enabled === true && <div className={styles.liveControls}>
        <StudioEditorField label="Keep until (IST)">
          <input type="datetime-local" disabled={locked} value={esportsDateTimeInput(completedUntil)}
            onChange={e => change("liveFeed", {
              ...event.liveFeed, enabled: true, showLiveBadge: false,
              completedUntil: e.target.value ? `${e.target.value.length === 16 ? `${e.target.value}:00` : e.target.value}+05:30` : null,
            })}/>
        </StudioEditorField>
      </div>}
      <div className={styles.liveControls}><h5>Show live badge</h5>
        <div className={s.feedToggle} role="group" aria-label="Show live badge">
          <StudioEditorButton aria-pressed={badge} disabled={locked || !ongoing || !enabled} onClick={() => { if (!badge) change("liveFeed", { ...event.liveFeed, enabled, showLiveBadge: true }); }}>Show</StudioEditorButton>
          <StudioEditorButton aria-pressed={!badge} disabled={locked || !ongoing || !enabled} onClick={() => { if (badge) change("liveFeed", { ...event.liveFeed, enabled, showLiveBadge: false }); }}>Hide</StudioEditorButton>
        </div>
      </div>
      {event.stages.length > 0 && <div className={styles.liveControls}><EsportsSelect label="Live Feed stage" value={state.stageId ?? ""} disabled={locked || !canToggleFeed || liveMatch}
        options={event.stages.map(stage => ({ value: stage.id, label: stage.name }))}
        onValueChange={id => { if (!locked && canToggleFeed && id !== state.stageId) change("lifecycle", { ...event.lifecycle, stageId: id }); }}/></div>}
    </div>
    </StudioEditorCard>
    {ongoing && <StudioEditorCard title="Match status" actions={<StudioEditorButton onClick={onEditMatches}>Open Matches</StudioEditorButton>}>
      {match ? <>
        <EsportsSelect label="Match" value={match.id} disabled={locked || liveMatch}
          options={options.map(row => ({ value: row.id, label: row.label }))} onValueChange={setSelectedMatch}/>
        <div className={styles.statsActions}>
          <StudioEditorButton emphasis="primary" disabled={!canOperate} onClick={() => operate("live")}>
            {liveMatch ? "Confirm still live" : "Mark match live"}
          </StudioEditorButton>
          <StudioEditorButton disabled={!canOperate || state.activeMatchId !== match.id || !liveMatch} onClick={() => operate("break")}>Start break</StudioEditorButton>
          <StudioEditorButton disabled={!canOperate || state.activeMatchId !== match.id || state.matchState === "result-pending"} onClick={() => operate("result-pending")}>Await result</StudioEditorButton>
        </div>
        <p>Publish to show the change on Live Feed. A live confirmation expires after 15 minutes.</p>
      </> : <p>Schedule a match in this stage to manage its live status.</p>}
    </StudioEditorCard>}
    <StudioEditorCard title="Live Feed preview">
      <StudioEditorFacts items={[
        { label: "Event status", value: phase },
        { label: "Feed visibility", value: state.feedVisible ? "Visible after publishing" : "Hidden" },
        ...(completed && state.feedVisible && completedUntil ? [{ label: "Visible until", value: formatEsportsDateTime(completedUntil) }] : []),
        { label: "Live badge", value: state.matchLive ? "Live now" : badge ? "Awaiting live match" : "Hidden" },
        ...(state.matchState ? [{ label: "Match status", value: { live:"Live", break:"Break", "result-pending":"Result pending", completed:"Completed" }[state.matchState] }] : []),
      ]}/>
      {state.feedVisible && <CompetitionLiveFeed record={{
        id: event.id, game: event.game, published: { ...event, lifecycle: { ...event.lifecycle, ...state } }, checkedAt, publishedAt: checkedAt,
      }} now={now}/>}
    </StudioEditorCard>
  </>;
}

function SourceField({ event, url, onChange, locked }: { event: Competition; url: string; locked: boolean; onChange: (url: string) => void }) {
  return <EsportsSelect label="Source" value={url} disabled={locked} onValueChange={onChange} wide
    options={competitionSourceOptions(event.sources, url)}/>;
}

const broadcastKinds: Record<Broadcast["kind"], string> = { live: "Livestream", recording: "Recording", channel: "Channel", trailer: "Trailer" };

function broadcastUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function broadcastMatches(event: Competition) {
  return [...new Map([
    ...(event.fixtures ?? []).map(row => ({ id: row.id, stageId: row.stageId, label: row.label })),
    ...event.brMatches.map(row => ({ id: row.id, stageId: row.stageId, label: `Match ${row.number ?? "—"} · ${row.map}` })),
    ...event.series.map(row => ({ id: row.id, stageId: row.stageId,
      label: row.teamIds.map(id => event.teams.find(team => team.id === id)?.name ?? "Awaiting team").join(" vs ") })),
  ].map(row => [row.id, row])).values()];
}

export function CompetitionBroadcasts({ event, change, locked, container }: SectionProps & { container: HTMLElement | null }) {
  const [editing, setEditing] = useState<Broadcast | null>(null);
  const [removing, setRemoving] = useState<Broadcast | null>(null);
  const [kind, setKind] = useState("");
  const [stageId, setStageId] = useState("");
  const rows = event.broadcasts ?? [];
  const visible = rows.filter(row => (!kind || row.kind === kind) && (!stageId || row.stageId === stageId));
  const firstSource = event.sources.find(source => !source.retired);
  const matches = new Map(broadcastMatches(event).map(row => [row.id, row.label]));
  return <>
    <StudioEditorCard title="Broadcast library" actions={<StudioEditorButton emphasis="primary"
    disabled={locked || !firstSource || rows.length >= 300} onClick={() => {
      if (firstSource) setEditing({ id: crypto.randomUUID(), title: "", url: "", kind: kind as Broadcast["kind"] || "recording",
        stageId: stageId && kind !== "trailer" ? stageId : null, sourceUrl: firstSource.url });
    }}>
      <PlusIcon size={16} aria-hidden="true"/>Add broadcast
    </StudioEditorButton>}>
      {rows.length > 0 && <>
        <StudioEditorFacts items={[
          { label: "Livestreams", value: rows.filter(row => row.kind === "live").length },
          { label: "Recordings", value: rows.filter(row => row.kind === "recording").length },
          { label: "Channels", value: rows.filter(row => row.kind === "channel").length },
          { label: "Trailers", value: rows.filter(row => row.kind === "trailer").length },
        ]}/>
        <StudioEditorFields>
          <EsportsSelect label="Broadcast type" value={kind} onValueChange={setKind}
            options={[{ value: "", label: "All types" }, ...Object.entries(broadcastKinds).map(([value, label]) => ({ value, label }))]}/>
          {event.stages.length > 0 && <EsportsSelect label="Stage" value={stageId} onValueChange={setStageId}
            options={[{ value: "", label: "All stages" }, ...event.stages.map(stage => ({ value: stage.id, label: stage.name }))]}/>}
        </StudioEditorFields>
      </>}
      {!rows.length && <StudioEditorNotice>No broadcasts added.</StudioEditorNotice>}
      {!firstSource && <StudioEditorNotice>Add a source in Event details → Sources to add a broadcast.</StudioEditorNotice>}
      {rows.length > 0 && !visible.length && <StudioEditorNotice>No broadcasts match these filters.{" "}
        <StudioEditorButton onClick={() => { setKind(""); setStageId(""); }}>Clear filters</StudioEditorButton>
      </StudioEditorNotice>}
    </StudioEditorCard>
    <div className={s.matchCards} aria-label="Broadcast cards">
      {visible.map(row => {
        const videoId = row.url ? youtubeVideoId(row.url) : null;
        const stage = event.stages.find(item => item.id === row.stageId);
        return <article key={row.id} className={`${s.matchCard} ${s.broadcastCard}`} aria-label={row.title}>
          <header className={s.broadcastHeader}>
            <span className={s.broadcastKind} data-kind={row.kind}>
              {row.kind === "recording" ? <PlayIcon size={14} aria-hidden="true"/> : <BroadcastIcon size={14} aria-hidden="true"/>}{broadcastKinds[row.kind]}
            </span>
            {broadcastUrl(row.url) && <a className={navigation.control} href={row.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${row.title}`}>Open<ArrowUpRightIcon size={14} aria-hidden="true"/></a>}
          </header>
          <div className={s.broadcastArtwork}><BroadcastIcon size={34} aria-hidden="true"/>
            {videoId && <EsportsArtworkImage src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" width={320} height={180}/>}
          </div>
          <div className={s.broadcastCopy}>
            <h3 title={row.title}>{row.title}</h3>
            <dl className={`${s.cardMeta} ${styles.broadcastMeta}`}>
              {row.kind !== "trailer" && <div className={s.cardMetaWide}><dt>Stage</dt><dd>{stage?.name ?? "All stages"}</dd></div>}
              {row.matchId && <div className={s.cardMetaWide}><dt>Match</dt><dd>{matches.get(row.matchId) ?? "Match unavailable"}</dd></div>}
              {row.language && <div className={s.cardMetaWide}><dt>Language</dt><dd>{row.language}</dd></div>}
              {row.channelName && <div className={s.cardMetaWide}><dt>Channel</dt><dd>{row.channelName}</dd></div>}
              {row.airedOn && !row.startsAt && <div className={s.cardMetaWide}><dt>Broadcast date</dt><dd>{formatEsportsDate(row.airedOn)}</dd></div>}
              {row.startsAt && <div className={s.cardMetaWide}><dt>Start time</dt><dd>{formatEsportsDateTime(row.startsAt)}</dd></div>}
            </dl>
          </div>
          <footer>
            <StudioEditorButton disabled={locked} onClick={() => setEditing(row)}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit broadcast</StudioEditorButton>
            <StudioEditorButton emphasis="danger" disabled={locked} iconOnly aria-label={`Remove ${row.title}`} onClick={() => setRemoving(row)}><TrashIcon size={16} aria-hidden="true"/></StudioEditorButton>
          </footer>
        </article>;
      })}
    </div>
    {editing && <CompetitionBroadcastDialog value={editing} event={event} locked={locked} container={container} onClose={() => setEditing(null)}
      isNew={!rows.some(row => row.id === editing.id)} onApply={next => {
        change("broadcasts", rows.some(row => row.id === next.id) ? rows.map(row => row.id === next.id ? next : row) : [...rows, next]);
        if (kind && next.kind !== kind) setKind("");
        if (stageId && next.stageId !== stageId) setStageId("");
        setEditing(null);
      }}/>}
    {removing && <StudioDialog title="Remove broadcast?" compact destructive container={container} disabled={locked} onClose={() => setRemoving(null)}
      applyLabel="Remove broadcast" onApply={() => { change("broadcasts", rows.filter(row => row.id !== removing.id)); setRemoving(null); }}>
      <p>{removing.title} will be removed from this draft.</p>
    </StudioDialog>}
  </>;
}

function CompetitionBroadcastDialog({ value, event, locked, container, isNew, onClose, onApply }: {
  value: Broadcast; event: Competition; locked: boolean; container: HTMLElement | null; isNew: boolean; onClose: () => void; onApply: (next: Broadcast) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [previewSrc, setPreviewSrc] = useState<string>();
  const update = (changes: Partial<Broadcast>) => setDraft(current => ({ ...current, ...changes }));
  const link = draft.url.trim(), validLink = broadcastUrl(link);
  const embed = validLink ? broadcastEmbed(link, false, draft.kind === "recording" ? draft.startSeconds : undefined) : null;
  const validCue = draft.startSeconds === undefined || Number.isInteger(draft.startSeconds) && draft.startSeconds >= 0 && draft.startSeconds <= 86400;
  const time = esportsDateTimeInput(draft.startsAt);
  const matches = broadcastMatches(event).filter(row => !draft.stageId || row.stageId === draft.stageId);
  return <StudioDialog title={isNew ? "Add broadcast" : "Edit broadcast"} container={container} onClose={onClose} applyLabel="Apply broadcast"
    disabled={locked || !draft.title.trim() || !validLink || draft.kind === "recording" && embed?.provider === "YouTube" && !validCue ||
      draft.kind === "trailer" && embed?.provider !== "YouTube" || !event.sources.some(source => source.url === draft.sourceUrl)}
    onApply={() => onApply({ ...draft, title: draft.title.trim(), url: link, language: draft.language?.trim() || undefined,
      channelName: draft.channelName?.trim() || undefined,
      feed: draft.kind === "trailer" ? undefined : draft.feed,
      startSeconds: draft.kind === "recording" && embed?.provider === "YouTube" ? draft.startSeconds : undefined,
      ...(draft.kind === "trailer" && { stageId: null, matchId: null, startsAt: null, airedOn: undefined }),
    })}>
    <StudioEditorCard title="Broadcast details">
      <StudioEditorFields>
        <StudioEditorField label="Broadcast title" wide><input value={draft.title} maxLength={300} disabled={locked} onChange={input => update({ title: input.target.value })}/></StudioEditorField>
        <StudioEditorField label="Broadcast URL" wide hint={draft.kind === "trailer" ? "Use the YouTube video link." : link && !validLink ? "Enter an HTTPS link." : undefined}>
          <input type="url" aria-invalid={Boolean(link && !validLink)} value={draft.url} disabled={locked} onChange={input => update({ url: input.target.value })}/>
        </StudioEditorField>
        <EsportsSelect label="Broadcast type" value={draft.kind} disabled={locked} onValueChange={kind => update({ kind: kind as Broadcast["kind"] })}
          options={Object.entries(broadcastKinds).map(([value, label]) => ({ value, label }))}/>
        {draft.kind !== "trailer" && <><EsportsSelect label="Stage" value={draft.stageId ?? ""} disabled={locked} onValueChange={stageId => update({ stageId: stageId || null, matchId: null })}
          options={[{ value: "", label: "All stages" }, ...event.stages.map(stage => ({ value: stage.id, label: stage.name }))]}/>
        <EsportsSelect label="Match" value={draft.matchId ?? ""} disabled={locked}
          options={[{ value:"", label:"All matches" }, ...matches.map(row => ({ value: row.id, label: row.label }))]}
          onValueChange={matchId => update({ matchId: matchId || null, stageId: matches.find(row => row.id === matchId)?.stageId ?? draft.stageId })}/></>}
        <StudioEditorField label="Language"><input value={draft.language ?? ""} maxLength={80} disabled={locked}
          onChange={input => update({ language: input.target.value })}/></StudioEditorField>
        <StudioEditorField label="Channel name"><input value={draft.channelName ?? ""} maxLength={180} disabled={locked}
          onChange={input => update({ channelName: input.target.value })}/></StudioEditorField>
        {draft.kind !== "trailer" && <EsportsSelect label="Feed" value={draft.feed ?? ""} disabled={locked}
          options={[{value:"",label:"Unspecified"},{value:"main",label:"Main feed"},{value:"map",label:"Map feed"},{value:"team-pov",label:"Team POV"}]}
          onValueChange={feed => update({feed:(feed || undefined) as Broadcast["feed"]})}/>}
        {draft.kind === "recording" && embed?.provider === "YouTube" && <StudioEditorField label="Replay start (seconds)">
          <input type="number" min={0} max={86400} step={1} value={draft.startSeconds ?? ""} disabled={locked}
            onChange={input => update({startSeconds:input.target.value === "" ? undefined : Number(input.target.value)})}/></StudioEditorField>}
        {draft.kind !== "trailer" && <>
          <StudioEditorField label="Broadcast date"><input type="date" value={draft.airedOn ?? ""} disabled={locked}
            onChange={input => update({ airedOn: input.target.value || undefined })}/></StudioEditorField>
          <StudioEditorField label="Start time (IST)"><input type="datetime-local" value={time} disabled={locked} onChange={input =>
            update({ startsAt: input.target.value ? `${input.target.value}+05:30` : null })}/></StudioEditorField>
        </>}
        <SourceField event={event} url={draft.sourceUrl} locked={locked} onChange={sourceUrl => update({ sourceUrl })}/>
      </StudioEditorFields>
    </StudioEditorCard>
    {validLink && <StudioEditorCard title="Broadcast preview" actions={<>
      {embed && previewSrc !== embed.src && <StudioEditorButton onClick={() => setPreviewSrc(embed.src)}>
        <PlayIcon size={15} aria-hidden="true"/>Load preview
      </StudioEditorButton>}
      <a className={navigation.control} href={link} target="_blank" rel="noopener noreferrer">Open broadcast<ArrowUpRightIcon size={14} aria-hidden="true"/></a>
    </>}>
      {embed && previewSrc === embed.src
        ? <iframe className={s.broadcastPreview} title={draft.title || "Broadcast preview"} src={embed.src} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
        : <p>{embed ? `Preview this ${embed.provider} broadcast or open it on the provider’s site.` : "This link opens on the provider’s site."}</p>}
    </StudioEditorCard>}
  </StudioDialog>;
}

export function CompetitionAwards({ event, change, locked, container }: SectionProps & { container: HTMLElement | null }) {
  const [editing, setEditing] = useState<{ index?: number; award: CompetitionAward } | null>(null);
  const [prizeEntry, setPrizeEntry] = useState("");
  const [rewardEntry, setRewardEntry] = useState("");
  const [removing, setRemoving] = useState<number | null>(null);
  const award = editing?.award;
  const team = event.teams.find(row => row.id === award?.recipientTeamId);
  const players = team ? competitionRoster(team).filter(player => !player.isStaff || player.id === award?.recipientPlayerId) : [];
  const currency = event.prizeBreakdown?.currency ?? readCompetitionPrize(event.prizePool)?.currency ?? "INR";
  const prizeAmount = prizeEntry.trim() ? Number(prizeEntry) : undefined;
  const validPrize = prizeAmount === undefined || /^\d+$/.test(prizeEntry.trim()) && prizeAmount <= 1e10;
  function open(award: CompetitionAward, index?: number) {
    setPrizeEntry(award.presentation?.prizeInr === undefined ? "" : String(award.presentation.prizeInr));
    setRewardEntry(award.presentation?.rewardLabel ?? "");
    setEditing({ index, award });
  }
  function edit(changes: Partial<CompetitionAward>) {
    setEditing(current => current && { ...current, award: { ...current.award, ...changes } });
  }
  const firstSource = event.sources.find(source => !source.retired);
  return <>
    <StudioEditorCard title="MVPs & awards" actions={<StudioEditorButton emphasis="primary"
      disabled={locked || !firstSource || event.awards.length >= 2000} onClick={() => {
        if (firstSource) open({ title:"", recipient:"", sourceUrl:firstSource.url });
      }}>
      <PlusIcon size={16} aria-hidden="true"/>Add award
    </StudioEditorButton>}>
      <p>{firstSource ? "Link a roster player to show their stats on the Awards tab." : "Add a verified event source before adding an award."}</p>
      <p>{event.awards.length} {event.awards.length === 1 ? "award" : "awards"} in this draft</p>
    </StudioEditorCard>
    <StudioPodiumArtwork event={event} onChange={podium => change("podium", podium)} locked={locked} container={container}/>
    {event.awards.length > 0 && <StudioEditorCardGrid>{event.awards.map((row, index) => {
      const recipientTeam = event.teams.find(team => team.id === row.recipientTeamId);
      const image = row.photoSrc || (recipientTeam && event.media?.teamLogos?.[recipientTeam.id]);
      const prize = row.presentation?.prizeInr;
      return <StudioEditorCard key={row.presentation?.id ?? index} title={row.title}>
      {image && <EsportsArtworkImage src={image} alt="" width={400} height={225} className={styles.awardPhoto}/>}
      <strong>{competitionAwardRecipient(event, row)}</strong>
      <StudioEditorFacts items={[
        { label:"Team", value:recipientTeam?.name ?? "Team not linked" },
        { label:"Prize", value:[prize ? competitionPayoutLabel(prize, currency) : undefined, row.presentation?.rewardLabel].filter(Boolean).join(" · ") || "Amount not recorded" },
      ]}/>
      {row.description && <p>{row.description}</p>}
      <div className={styles.actions}>
        <StudioEditorButton disabled={locked} onClick={() => open(row, index)}>Edit award</StudioEditorButton>
        <StudioEditorButton emphasis="danger" iconOnly aria-label={"Remove " + row.title} disabled={locked} onClick={() => setRemoving(index)}><TrashIcon size={16} aria-hidden="true"/></StudioEditorButton>
      </div>
    </StudioEditorCard>;})}</StudioEditorCardGrid>}
    {editing && award && <StudioDialog title={editing.index === undefined ? "Add award" : "Edit award"} container={container}
      onClose={() => setEditing(null)} disabled={locked || !award.title.trim() || !award.recipient.trim() || !award.sourceUrl || !validPrize} applyLabel="Apply award" onApply={() => {
        const rewardLabel = rewardEntry.trim() || undefined;
        const presentation = award.presentation || prizeAmount !== undefined || rewardLabel ? {
          id:award.presentation?.id ?? crypto.randomUUID(), scope:"Tournament" as const,
          ...award.presentation, prizeInr:prizeAmount, rewardLabel,
        } : undefined;
        const next = { ...award, title:award.title.trim(), recipient:award.recipient.trim(), description:award.description?.trim() || undefined, presentation };
        change("awards", editing.index === undefined ? [...event.awards,next] : event.awards.map((row,i) => i === editing.index ? next : row));
        setEditing(null);
      }}>
      <StudioEditorCard title="Award details"><StudioEditorFields>
        <StudioEditorField label="Award title" wide><input value={award.title} maxLength={300} onChange={input => edit({title:input.target.value})}/></StudioEditorField>
        <EsportsSelect label="Recipient team" value={team?.id ?? ""} disabled={locked} menuAppearance="profile"
          options={[{value:"",label:"No team linked"}, ...event.teams.map(row => ({value:row.id,label:row.name}))]} onValueChange={id => {
            const next = event.teams.find(row => row.id === id);
            const recipient = award.recipientPlayerId ? "" : competitionAwardRecipient(event, award);
            edit({ recipientTeamId: next?.id, recipientPlayerId: undefined,
              recipient: !award.recipientPlayerId && (!recipient || recipient === team?.name) ? next?.name ?? recipient : recipient });
          }}/>
        {team && <EsportsSelect label="Recipient player" value={award.recipientPlayerId ?? ""} disabled={locked || !players.length} menuAppearance="profile"
          options={[{value:"",label:"No player linked"}, ...players.map(player => ({value:player.id,label:player.name}))]}
          onValueChange={id => {
            const player = players.find(row => row.id === id);
            edit({ recipientPlayerId:player?.id, recipient:player?.name ?? competitionAwardRecipient(event, award) });
          }}/>}
        {!award.recipientPlayerId && <StudioEditorField label="Recipient name" hint="Use the name from the award announcement.">
          <input value={award.recipient} disabled={locked} maxLength={300} onChange={input => edit({recipient:input.target.value})}/>
        </StudioEditorField>}
        <StudioEditorField label={`Cash prize (${currency})`} hint="Leave blank if the amount was not reported.">
          <input type="number" inputMode="numeric" min={0} max={1e10} step={1} value={prizeEntry} disabled={locked}
            aria-invalid={!validPrize || undefined} onChange={input => setPrizeEntry(input.target.value)}/>
        </StudioEditorField>
        <StudioEditorField label="Non-cash reward" hint="Use for an item or honorary title.">
          <input value={rewardEntry} disabled={locked} maxLength={160} onChange={input => setRewardEntry(input.target.value)}/>
        </StudioEditorField>
        <SourceField event={event} url={award.sourceUrl} locked={locked} onChange={sourceUrl => edit({sourceUrl})}/>
        <StudioEditorField label="Public caption" wide><textarea rows={3} value={award.description ?? ""} maxLength={700} onChange={input => edit({description:input.target.value})}/></StudioEditorField>
      </StudioEditorFields></StudioEditorCard>
      <StudioEditorCard title="Award media">
        <StudioImageField label="Award photo" eventId={event.id} game={event.game} kind="award" value={award.photoSrc}
          artwork={award.editorArtwork} background={award.presentation?.photoBackground} disabled={locked}
          onChange={(src, editorArtwork) => edit({ photoSrc: src || undefined, editorArtwork, presentation: {
            id: award.presentation?.id ?? crypto.randomUUID(), scope: "Tournament",
            ...award.presentation, photoKind: src ? "ceremony" : undefined, photoPosition: src ? "center" : undefined,
            photoComposed: Boolean(src), photoBackground: editorArtwork
              ? studioImageBackgrounds[editorArtwork.views.award?.background ?? "none"] : undefined,
          } })}/>
      </StudioEditorCard>
    </StudioDialog>}
    {removing !== null && <StudioDialog title="Remove award?" container={container} onClose={() => setRemoving(null)} destructive applyLabel="Remove award" onApply={() => {
      change("awards", event.awards.filter((_, index) => index !== removing));
      setRemoving(null);
    }}><p>{event.awards[removing]?.title} will be removed from this draft.</p></StudioDialog>}
  </>;
}

function metricLabels(metrics: Record<string, number | null>, preferred: string[] = []) {
  const keys = [...new Set([...preferred, ...Object.keys(metrics)])].filter(key => key in metrics);
  return Object.fromEntries(keys.map(key => [
    key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, letter => letter.toUpperCase()), metrics[key],
  ]));
}

function competitionStats(event: Competition) {
  const names = new Map(event.teams.map(team => [team.id, team]));
  const matches = competitionStatMatches(event);
  const rosters = new Map(event.teams.map(team => [team.id, new Map(team.roster.map(player => [player.id, player.name]))]));
  const totals = competitionPlayerStageTotals(event);
  const scores = competitionPlayerStatistics(event).filter(row => row.matchId !== null);
  const columns = (rows: typeof totals) => competitionPlayerMetricColumns(event.format, statMetricOptions(rows), event.metricOrder?.player, true);
  const totalsColumns = columns(totals), matchColumns = columns(scores);
  const players: StudioStatRow[] = [...totals, ...scores].map(row => {
    const team = names.get(row.teamId);
    const match = row.matchId ? matches.get(row.matchId) : undefined;
    const metrics = Object.fromEntries((row.matchId ? matchColumns : totalsColumns).map(key => [competitionMetricLabel(key), row.metrics[key] ?? null]));
    return {
      id: row.id, playerId: row.playerId, name: rosters.get(row.teamId)?.get(row.playerId) ?? "Player unavailable",
      team: team?.name, teamId: row.teamId, stageId: row.stageId, matchId: row.matchId,
      scope: match?.label ?? (row.matchId ? "Scorecard" : "Stage total"), map: match?.map, date: match?.date,
      metrics: !row.matchId && row.metrics.matches && row.metrics.eliminations != null
        ? { ...metrics, Average: row.metrics.eliminations / row.metrics.matches } : metrics,
    };
  });
  const sourced = new Set((event.teamStatistics ?? []).map(row => row.stageId + ":" + row.teamId));
  const stages = event.stages.flatMap(stage => competitionStageBoards(event, stage.id));
  const teams: StudioStatRow[] = [
    ...(event.teamStatistics ?? []).map(row => ({
      id:row.id, teamId:row.teamId, stageId:row.stageId, name:names.get(row.teamId)?.name ?? "Team unavailable",
      scope:"Source totals", metrics:metricLabels(row.metrics,event.metricOrder?.team),
    })),
    ...stages.flatMap(board => board.rows.filter(row => !sourced.has(board.stageId + ":" + row.teamId)).map(row => ({
      id:board.stageId + ":" + (board.lobby ?? "") + ":" + row.teamId, teamId:row.teamId, stageId:board.stageId, name:names.get(row.teamId)?.name ?? "Team unavailable",
      scope:board.scorecardsOnly ? board.lobby ?? "Recorded scorecards" : board.throughMatch !== null ? "Through match " + board.throughMatch : "Stage standings",
      metrics:{ "Matches":row.played, "Wins":row.wins, "Eliminations":row.eliminations, "Placement points":row.placementPoints, "Total points":row.points },
    }))),
  ];
  const confirmedTeams = new Set(teams.map(row => row.stageId + ":" + row.teamId));
  const recordedTeams = new Map<string, StudioStatRow & { metrics: { Matches: number; Wins: number; Eliminations: number } }>();
  for (const match of event.brMatches) {
    for (const result of match.results) {
      const key = match.stageId + ":" + result.teamId;
      if (confirmedTeams.has(key)) continue;
      const total = recordedTeams.get(key) ?? {
        id: key, stageId: match.stageId, teamId: result.teamId, name: names.get(result.teamId)?.name ?? "Team unavailable",
        scope: "Recorded scorecards", metrics: { Matches: 0, Wins: 0, Eliminations: 0 },
      };
      total.metrics.Matches++;
      total.metrics.Wins += Number(result.placement === 1);
      total.metrics.Eliminations += result.eliminations;
      recordedTeams.set(key, total);
    }
  }
  teams.push(...recordedTeams.values());
  return { players, teams };
}

export function CompetitionStatistics({ event, onEditMatches }: { event: Competition; onEditMatches: () => void }) {
  const { players, teams } = useMemo(() => competitionStats(event), [event]);
  const currentStage = event.lifecycle?.stageId ?? event.standings.at(-1)?.stageId;
  const initialStage = currentStage && (players.some(row => row.stageId === currentStage) || teams.some(row => row.stageId === currentStage)) ? currentStage : "";
  return <StudioStatsExplorer name={event.id} players={players} teams={teams} onEditMatches={onEditMatches} splitPlayerStats
    standardPlayerColumns={event.format === "battle-royale"} teamLogos={event.media?.teamLogos}
    initialStage={initialStage}
    teamOptions={event.teams.map(team => ({value:team.id,label:team.name}))} stages={event.stages.map(stage => ({value:stage.id,label:stage.name}))}/>;
}
