"use client";

import { useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { allowedSource } from "@/lib/esports/competition-validation.mjs";
import { prepareCompetitionResultsImport, resultsImportLimit } from "@/lib/esports/competition-results-import";
import { scorecardCsvColumns } from "@/lib/esports/scorecard-csv";
import { csvCell } from "@/lib/esports/studio-match-csv";
import { EsportsSelect } from "../esports-select";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorTable, StudioFilePicker } from "./studio-editor-ui";
import { downloadStudioFile } from "./studio-match-editor";

export function StudioResultsImport({ event, stageId, container, onClose, onApply }: {
  event: Competition; stageId?: string; container: HTMLElement | null; onClose: () => void; onApply: (document: Competition) => void;
}) {
  const sources = event.sources.filter(source => !source.retired && allowedSource(source.url, event.game));
  const [source, setSource] = useState(sources[0]?.url ?? "");
  const [reference, setReference] = useState("");
  const [text, setText] = useState("");
  const [filename, setFilename] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Awaited<ReturnType<typeof prepareCompetitionResultsImport>> | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const br = event.format === "battle-royale";
  const selected = proposal?.changes.find(match => match.id === selectedMatchId) ?? proposal?.changes[0];

  function reset() { setProposal(null); setSelectedMatchId(""); setError(""); }
  function downloadTemplate() {
    const includesStage = (row: { stageId: string }) => !stageId || row.stageId === stageId;
    if (!br) {
      const series = event.series.filter(includesStage).map(({ id, score, maps }) => ({ id, score, maps }));
      downloadStudioFile(event.id + "-series.json", JSON.stringify({ eventId: event.id, series }, null, 2), "application/json");
      return;
    }
    const rows = event.brMatches.filter(includesStage).flatMap(match => match.results.map(result =>
      [match.id, result.teamId, result.placement, result.eliminations, result.points]));
    const fixtures = (event.fixtures ?? []).filter(row => includesStage(row) && !row.cancelled && !event.brMatches.some(match => match.id === row.id));
    for (const fixture of fixtures) for (const teamId of fixture.match?.teamIds ?? []) rows.push([fixture.id, teamId, null, null, null]);
    downloadStudioFile(event.id + "-scorecards.csv", [scorecardCsvColumns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n"), "text/csv");
  }

  async function review() {
    reset(); setBusy(true);
    try { setProposal(await prepareCompetitionResultsImport(event, text, reference, source, new Date().toISOString())); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not read the results file."); }
    finally { setBusy(false); }
  }

  return <StudioDialog title="Review results import" wide container={container} onClose={onClose} applyLabel="Apply results to draft"
    disabled={!proposal || busy} onApply={() => { if (proposal) onApply(proposal.document); }}>
    <StudioEditorCard title="Source report" actions={<StudioEditorButton onClick={downloadTemplate}>Download template</StudioEditorButton>}>
      <StudioEditorFields>
        <EsportsSelect label="Event source" wide value={source} disabled={busy} onValueChange={value => { setSource(value); reset(); }}
          options={sources.map(item => ({ value: item.url, label: item.label }))}/>
        <StudioEditorField label="Source reference" hint="Use the report ID or an identifier from the source." wide>
          <input value={reference} maxLength={160} disabled={busy} onChange={input => { setReference(input.target.value); reset(); }}/>
        </StudioEditorField>
        <StudioEditorField label={br ? "Scorecard CSV" : "Series JSON"} hint={br ? "Keep the match and team IDs. Include every team for each match you update." : "Keep the event and series IDs. Remove series you are leaving untouched."} wide>
          <textarea rows={6} value={text} maxLength={resultsImportLimit} spellCheck={false} disabled={busy}
            onChange={input => { setText(input.target.value); setFilename(""); reset(); }}/>
        </StudioEditorField>
      </StudioEditorFields>
      <StudioFilePicker label={br ? "Choose CSV" : "Choose JSON"} accept={br ? ".csv,text/csv" : ".json,application/json"} disabled={busy} onFile={async file => {
        reset(); setBusy(true);
        try {
          if (file.size > resultsImportLimit) throw Error("Choose a results file smaller than 2 MB.");
          setText(await file.text()); setFilename(file.name);
        } catch (error) { setText(""); setFilename(""); setError(error instanceof Error ? error.message : "Could not open the file."); }
        finally { setBusy(false); }
      }}/>
      {filename && <p>{filename}</p>}
      <StudioEditorButton disabled={busy || !reference.trim() || !source || !text.trim()} onClick={() => void review()}>Review changes</StudioEditorButton>
    </StudioEditorCard>
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    {proposal && selected && <StudioEditorCard title={`Matches to update · ${proposal.changes.length}`} actions={proposal.changes.length > 1 &&
      <EsportsSelect label="Match to review" value={selected.id} onValueChange={setSelectedMatchId}
        options={proposal.changes.map((match, index) => ({ value: match.id, label: `${index + 1}. ${match.match}` }))}/> }>
      <h3>{selected.match}</h3>
      <StudioEditorTable label="Results import review"><table>
        <thead><tr><th scope="col">{br ? "Team" : "Result"}</th><th scope="col">Current draft</th><th scope="col">After import</th></tr></thead>
        <tbody>{selected.differences.map(row => <tr key={row.id}><th scope="row">{row.label}</th><td>{row.before}</td><td>{row.after}</td></tr>)}</tbody>
      </table></StudioEditorTable>
    </StudioEditorCard>}
  </StudioDialog>;
}
