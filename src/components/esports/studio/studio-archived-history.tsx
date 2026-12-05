"use client";

import { useEffect, useState } from "react";
import type { CompetitionHistory, ImportedEventRecord } from "@/lib/esports/competition";
import { formatEsportsDateTime } from "@/lib/esports/date-time";
import { StudioEditorButton, StudioEditorDetails, StudioEditorNotice } from "./studio-editor-ui";
import { StudioVersionHistory } from "./studio-version-history";
import { downloadStudioFile } from "./studio-match-editor";

export function StudioArchivedHistory({ event }: { event: ImportedEventRecord }) {
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState<number | null>(null);
  const [response, setResponse] = useState<{ before: number | null; history: CompetitionHistory[]; next: number | null; error?: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const current = response?.before === before ? response : null;
  const url = `/api/admin/esports/imported-events?game=${event.game}&id=${encodeURIComponent(event.id)}`;

  useEffect(() => {
    if (!open || current) return;
    const controller = new AbortController();
    void fetch(`${url}&view=archived-history${before ? `&before=${before}` : ""}`, { signal: controller.signal, cache: "no-store" }).then(async reply => {
      const data = await reply.json();
      if (!reply.ok) throw Error(data.error);
      if (!controller.signal.aborted) setResponse({ before, ...data });
    }).catch(error => {
      if (!controller.signal.aborted) setResponse({ before, history: [], next: null, error: error.message });
    });
    return () => controller.abort();
  }, [before, current, open, url]);

  async function download(revision: number) {
    setExporting(true); setExportError("");
    try {
      const response = await fetch(`${url}&view=archived-revision&revision=${revision}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      downloadStudioFile(`${event.id}-studio-revision-${revision}.json`, JSON.stringify(result.document, null, 2), "application/json");
    } catch (error) { setExportError(error instanceof Error ? error.message : "Could not download the archived revision."); }
    finally { setExporting(false); }
  }

  return <StudioEditorDetails title="Archived Studio history" onToggle={setOpen}>
    {open && (current?.error ? <StudioEditorNotice error>{current.error} <StudioEditorButton onClick={() => setResponse(null)}>Retry</StudioEditorButton></StudioEditorNotice>
      : !current ? <StudioEditorNotice>Loading archived revisions…</StudioEditorNotice>
      : !current.history.length ? <p>No separate Studio versions were recorded for this event.</p>
      : <StudioVersionHistory versions={current.history.map(row => ({ id: row.id, title: `Studio revision ${row.id}`,
        date: row.at, label: formatEsportsDateTime(row.at), action: row.action, note: row.note }))} disabled={exporting}
        onExport={revision => void download(revision)} onLatest={before ? () => setBefore(null) : undefined}
        onOlder={current.next ? () => setBefore(current.next) : undefined}/>)}
    {exportError && <StudioEditorNotice error>{exportError}</StudioEditorNotice>}
  </StudioEditorDetails>;
}
