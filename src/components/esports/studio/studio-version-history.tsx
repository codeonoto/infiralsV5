"use client";

import { ArrowCounterClockwiseIcon, ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { StudioEditorButton, StudioEditorCard } from "./studio-editor-ui";
import styles from "./studio-editor-ui.module.css";

type Version = { id: number; title: string; action: string; date: string; label: string; note?: string; editor?: string };
const versionActions: Record<string, string> = { save: "Draft saved", publish: "Published", finalize: "Results finalized", start: "Match started",
  break: "Break started", "confirm-live": "Live match confirmed", restore: "Restored draft", unpublish: "Unpublished", create: "Created", media: "Artwork updated" };

export function StudioVersionHistory({ versions, disabled, onRestore, onRefresh, onCompare, onLatest, onOlder, onExport }: {
  versions: Version[]; disabled?: boolean; onRestore?: (id: number) => void; onRefresh?: () => void; onCompare?: (id: number) => void;
  onLatest?: () => void; onOlder?: () => void;
  onExport?: (id: number) => void;
}) {
  return <StudioEditorCard title="Version history" actions={onRefresh && <StudioEditorButton disabled={disabled} onClick={onRefresh}>Refresh history</StudioEditorButton>}>
    {onRestore && <p>Restoring a version brings its data into the draft for review.</p>}
    {versions.length ? <ol className={styles.versions}>{versions.map(version => <li key={version.id}>
      <ClockCounterClockwiseIcon size={21} aria-hidden="true"/>
      <div><strong>{version.title}</strong><span>{versionActions[version.action] ?? version.action}</span><time dateTime={version.date}>{version.label}</time>
        {version.editor && <span>{version.editor}</span>}
        {version.note && <p>{version.note}</p>}
      </div>
      {onCompare && <StudioEditorButton aria-label={"Compare " + version.title.toLowerCase()} onClick={() => onCompare(version.id)}>Compare</StudioEditorButton>}
      {onRestore && <StudioEditorButton disabled={disabled} onClick={() => onRestore(version.id)} aria-label={"Restore " + version.title.toLowerCase() + " as draft"}>
        <ArrowCounterClockwiseIcon size={16} aria-hidden="true"/>Restore as draft
      </StudioEditorButton>}
      {onExport && <StudioEditorButton disabled={disabled} onClick={() => onExport(version.id)} aria-label={"Download " + version.title.toLowerCase()}>Download data</StudioEditorButton>}
    </li>)}</ol> : <p>Saved and published revisions will appear here.</p>}
    {(onLatest || onOlder) && <div className={styles.actions}>
      {onLatest && <StudioEditorButton onClick={onLatest}>Latest revisions</StudioEditorButton>}
      {onOlder && <StudioEditorButton onClick={onOlder}>Older revisions</StudioEditorButton>}
    </div>}
  </StudioEditorCard>;
}
