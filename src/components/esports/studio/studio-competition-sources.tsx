"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpRightIcon, PlusIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionSource } from "@/lib/esports/competition";
import { countCompetitionSourceReferences, editCompetitionSource, removeCompetitionSource } from "@/lib/esports/competition-source-management";
import { allowedSource, canonicalSource } from "@/lib/esports/competition-validation.mjs";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorFacts, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorToggle } from "./studio-editor-ui";
import navigation from "./studio-navigation-control.module.css";
import styles from "./studio-competition-editor.module.css";

type EditSource = { source?: CompetitionSource; label: string; url: string; confirmed: boolean };
const referenceLabels = { results: "Matches and results", broadcasts: "Broadcasts", evidence: "Evidence entries",
  awards: "Awards", liveStatus: "Live status", reports: "Import receipts" };

export function StudioCompetitionSources({ event, locked, container, referencesReady, loadReferences, feedback, onChange }: {
  event: Competition; locked: boolean; container: HTMLElement | null; referencesReady: boolean; loadReferences: () => void;
  feedback: ReactNode; onChange: (next: Competition) => void;
}) {
  const [entry, setEntry] = useState<EditSource | null>(null);
  const [removing, setRemoving] = useState<CompetitionSource | null>(null);
  const [error, setError] = useState("");
  const source = entry?.source ?? removing;
  const refs = source && referencesReady ? countCompetitionSourceReferences(event, source.url) : null;
  const referenceFacts = refs ? (Object.keys(referenceLabels) as (keyof typeof referenceLabels)[])
    .filter(key => refs[key]).map(key => ({ label: referenceLabels[key], value: refs[key] })) : [];
  const activeLinks = Boolean(refs && refs.results + refs.broadcasts + refs.evidence + refs.awards + refs.liveStatus);
  const entered = entry?.url.trim() ?? "";
  const approved = allowedSource(entered, event.game);
  const url = approved ? canonicalSource(entered) : entered;
  const unchangedUrl = Boolean(entry?.source && url === entry.source.url);
  const duplicate = event.sources.find(item => item.url === url && item.url !== entry?.source?.url);
  const editable = Boolean(entry?.label.trim() && (approved || unchangedUrl && entry.label.trim() === entry.source?.label) &&
    (!duplicate || entry.source && !duplicate.retired) && (!entry.source || unchangedUrl || referencesReady && (!activeLinks || entry.confirmed)));
  const lastActive = removing && !removing.retired && event.sources.filter(item => !item.retired).length <= 1;

  function open(item?: CompetitionSource) {
    setError("");
    if (item) loadReferences();
    setEntry({ source: item, label: item?.label ?? "", url: item?.url ?? "", confirmed: false });
  }
  function update(operation: () => Competition) {
    try {
      onChange(operation());
      setEntry(null); setRemoving(null); setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not change this source.");
    }
  }

  return <>
    <StudioEditorCard title="Event sources" actions={<StudioEditorButton emphasis="primary" disabled={locked || event.sources.length >= 2000}
      onClick={() => open()}><PlusIcon size={16} aria-hidden="true"/>Add source</StudioEditorButton>}>
      {event.sources.map(item => <div key={item.url} className={styles.sourceRow}>
        <div><strong>{item.label}</strong><small>{item.retired ? "Archived for import history" : `Checked ${formatEsportsDate(item.checkedAt)}`}</small></div>
        <div className={styles.actions}>
          <a className={navigation.control} href={item.url} target="_blank" rel="noreferrer">Open source<ArrowUpRightIcon size={16} aria-hidden="true"/></a>
          {!item.retired && <StudioEditorButton disabled={locked} aria-label={`Edit source ${item.label}`} onClick={() => open(item)}>Edit source</StudioEditorButton>}
          {!item.retired && <StudioEditorButton disabled={locked} aria-label={`Remove source ${item.label}`} onClick={() => {
            setError(""); loadReferences(); setRemoving(item);
          }}>Remove source</StudioEditorButton>}
        </div>
      </div>)}
    </StudioEditorCard>
    {entry && <StudioDialog title={entry.source ? "Edit event source" : "Register event source"} container={container} onClose={() => setEntry(null)}
      applyLabel={!entry.source ? "Add source to draft" : unchangedUrl ? "Apply source name" : "Replace source in draft"}
      disabled={locked || !editable} onApply={() => update(() => editCompetitionSource(event, entry.source?.url ?? null, entry, new Date().toISOString(), entry.confirmed))}>
      <StudioEditorCard title="Source details"><StudioEditorFields>
        <StudioEditorField label="Source name" wide><input value={entry.label} maxLength={300}
          onChange={input => setEntry({ ...entry, label: input.target.value })}/></StudioEditorField>
        <StudioEditorField label="Source URL" wide
          hint={duplicate?.retired ? "This URL is kept for past import receipts." : duplicate && !entry.source ? "This URL is already registered." :
            duplicate ? "Linked records will use the source already registered at this URL." :
            entered && !approved && !unchangedUrl ? "Use an approved source for this game." : undefined}>
          <input type="url" value={entry.url} onChange={input => setEntry({ ...entry, url: input.target.value, confirmed: false })}/>
        </StudioEditorField>
      </StudioEditorFields></StudioEditorCard>
      {entry.source && !unchangedUrl && (referencesReady ? <StudioEditorCard title="Linked records">
        {referenceFacts.length ? <StudioEditorFacts items={referenceFacts}/> : <p>This source has no linked records.</p>}
        {Boolean(refs?.reports) && <p>Existing import receipts will keep the original source URL.</p>}
        {activeLinks && <StudioEditorToggle label="The replacement supports these records" checked={entry.confirmed}
          onChange={confirmed => setEntry({ ...entry, confirmed })}/>}
      </StudioEditorCard> : feedback)}
      {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    </StudioDialog>}
    {removing && <StudioDialog title="Remove event source?" container={container} compact destructive onClose={() => setRemoving(null)}
      applyLabel="Remove source from draft" disabled={locked || !referencesReady || Boolean(referenceFacts.length || lastActive)}
      onApply={() => update(() => removeCompetitionSource(event, removing.url))}>
      <p>{removing.label}</p>
      {!referencesReady ? feedback : referenceFacts.length ? <><p>Replace the source to move its linked records.</p><StudioEditorFacts items={referenceFacts}/></> :
        lastActive ? <p>Register another source before removing this one.</p> : <p>This source has no linked records.</p>}
      {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    </StudioDialog>}
  </>;
}
