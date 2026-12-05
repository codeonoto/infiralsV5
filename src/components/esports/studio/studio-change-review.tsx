"use client";

import { useMemo, useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { compareStudioDocuments, type StudioChangeSection } from "@/lib/esports/studio-event-changes";
import { EsportsSelect } from "../esports-select";
import { studioEventSections } from "./studio-event-chrome";
import { StudioEditorButton, StudioEditorCard, StudioEditorTable } from "./studio-editor-ui";
import styles from "./studio-change-review.module.css";

const pageSize = 12;

function ChangeValue({ value }: { value: unknown }) {
  if (value === undefined || value === null) return <span className={styles.missing}>{value === null ? "Not recorded" : "—"}</span>;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value !== "object") return <span>{String(value)}</span>;
  if (Array.isArray(value) && value.every(item => typeof item !== "object" || item === null))
    return value.length ? <span>{value.map(item => item === null ? "—" : String(item)).join(" · ")}</span> : "Empty";
  return <details><summary>View values</summary><pre>{JSON.stringify(value, null, 2)}</pre></details>;
}

export function StudioChangeReview({ before, draft, beforeLabel, afterLabel = "Current draft" }: {
  before: Competition | null; draft: Competition; beforeLabel: string; afterLabel?: string;
}) {
  const changes = useMemo(() => compareStudioDocuments(before, draft), [before, draft]);
  const [section, setSection] = useState<StudioChangeSection | "">("");
  const [page, setPage] = useState(0);
  const shown = section ? changes.filter(change => change.section === section) : changes;
  const pages = Math.max(1, Math.ceil(shown.length / pageSize)), active = Math.min(page, pages - 1);
  const sections = studioEventSections.filter(tab => changes.some(change => change.section === tab.id));
  const title = new Map(sections.map(item => [item.id, item.label]));

  return <StudioEditorCard title="Event changes" actions={sections.length > 1 && <EsportsSelect
    label="Review section" value={section} options={[{ value: "", label: "All sections" },
      ...sections.map(item => ({ value: item.id, label: item.label }))]}
    onValueChange={value => { setSection(value as StudioChangeSection | ""); setPage(0); }}/>}
  >
    {changes.length === 0 ? <p>No event data changes between these versions.</p> : <>
      <p role="status">{shown.length.toLocaleString("en-IN")} {shown.length === 1 ? "change" : "changes"}</p>
      <StudioEditorTable label="Before and after values" className={styles.table}>
        <table><thead><tr><th scope="col">Field</th><th scope="col">{beforeLabel}</th><th scope="col">{afterLabel}</th></tr></thead>
        <tbody>{shown.slice(active * pageSize, (active + 1) * pageSize).map(change => <tr key={change.id}>
          <th scope="row"><small>{[title.get(change.section), change.subject].filter(Boolean).join(" · ")}</small>{change.field}</th>
          <td><ChangeValue value={change.before}/></td><td><ChangeValue value={change.after}/></td>
        </tr>)}</tbody></table>
      </StudioEditorTable>
      {pages > 1 && <nav className={styles.page} aria-label="Review pages">
        <StudioEditorButton disabled={!active} onClick={() => setPage(active - 1)}>Previous page</StudioEditorButton>
        <span>Page {active + 1} of {pages}</span>
        <StudioEditorButton disabled={active === pages - 1} onClick={() => setPage(active + 1)}>Next page</StudioEditorButton>
      </nav>}
    </>}
  </StudioEditorCard>;
}
