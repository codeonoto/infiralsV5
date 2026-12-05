"use client";
import { useState } from "react";
import { DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { matchCsv, prepareMatchCsv } from "@/lib/esports/studio-match-csv";
import { notify } from "@/components/ui/site-toaster";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioFilePicker } from "./studio-editor-ui";
import { downloadStudioFile } from "./studio-match-editor";
import s from "./studio.module.css";

export function StudioMatchCsv({ document, edit, container }: {
  document: StudioDocument;
  edit: (fn: (draft: StudioDocument) => void) => void;
  container: HTMLElement | null;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [review, setReview] = useState<ReturnType<typeof prepareMatchCsv> | null>(null);

  function applyCorrections() {
    try {
      const next = prepareMatchCsv(document, text);
      edit(draft => Object.assign(draft, next.document));
      setOpen(false);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Check the CSV.");
    }
  }

  function validate() {
    try {
      setReview(prepareMatchCsv(document, text));
    } catch (error) {
      setReview(null);
      notify.error(error instanceof Error ? error.message : "Check the CSV.");
    }
  }

  return <>
    <div className={s.actions}>
      <StudioEditorButton onClick={() => downloadStudioFile(document.event.id + "-matches.csv", matchCsv(document), "text/csv")}>
        <DownloadSimpleIcon size={16} aria-hidden="true"/>Export match CSV
      </StudioEditorButton>
      <StudioEditorButton onClick={() => setOpen(true)}>
        <UploadSimpleIcon size={16} aria-hidden="true"/>Import match CSV
      </StudioEditorButton>
    </div>
    {open && <StudioDialog title="Import match CSV" container={container} onClose={() => setOpen(false)}
      onApply={review ? applyCorrections : undefined} applyLabel="Apply match corrections">
      <StudioEditorCard title="Match corrections CSV" actions={
        <StudioFilePicker label="Choose CSV" accept=".csv,text/csv" onFile={async file => {
          if (file.size > 15 * 1024 * 1024) { notify.error("Use a CSV smaller than 15 MB."); return; }
          try {
            setText(await file.text());
            setReview(null);
          } catch {
            notify.error("Could not read the CSV.");
          }
        }}/>
      }>
        <p>Keep the match and team IDs from the exported CSV. Team score corrections update standings when you publish.</p>
        <StudioEditorField label="CSV"><textarea rows={10} value={text} onChange={event => {
          setText(event.target.value);
          setReview(null);
        }}/></StudioEditorField>
        <div><StudioEditorButton disabled={!text.trim()} onClick={validate}>Validate & preview</StudioEditorButton></div>
        {review && <p>{review.count} matches will be updated in this draft. Save the draft, then publish when ready.</p>}
      </StudioEditorCard>
    </StudioDialog>}
  </>;
}
