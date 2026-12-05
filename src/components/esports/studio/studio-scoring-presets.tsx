"use client";

import { useEffect, useState } from "react";
import type { CompetitionScoringPreset } from "@/lib/esports/competition";
import { validCompetitionScoring } from "@/lib/esports/competition-scoring.mjs";
import { EsportsSelect } from "../esports-select";
import { StudioEditorButton, StudioEditorField, StudioEditorNotice } from "./studio-editor-ui";
import styles from "./studio-editor-ui.module.css";

export function StudioScoringPresets({ eventId, scoring, onApply }: {
  eventId: string; scoring: CompetitionScoringPreset["scoring"]; onApply: (scoring: CompetitionScoringPreset["scoring"]) => void;
}) {
  const [presets, setPresets] = useState<CompetitionScoringPreset[]>([]);
  const [canWrite, setCanWrite] = useState(false);
  const [selection, setSelection] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const endpoint = "/api/admin/esports/scoring-presets?event=" + encodeURIComponent(eventId);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(endpoint, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error("Scoring presets could not load.");
      const data = await response.json();
      if (!Array.isArray(data.presets)) throw Error("Scoring presets could not load.");
      setPresets(data.presets);
      setCanWrite(data.canWrite);
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [endpoint]);

  const existing = presets.find(preset => preset.name.toLowerCase() === name.trim().toLowerCase());

  async function save() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, scoring, revision: existing?.revision ?? 0 }) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Scoring preset could not be saved.");
      const preset: CompetitionScoringPreset = result.preset;
      setPresets(rows => [...rows.filter(row => row.name !== preset.name), preset].sort((a, b) => a.name.localeCompare(b.name)));
      setSelection(preset.name);
      setName(preset.name);
      setMessage("Preset saved for this game.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Scoring preset could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    {presets.length > 0 && <EsportsSelect label="Game scoring preset" value={selection} placeholder="Choose a saved preset"
      options={presets.map(preset => ({ value: preset.name, label: preset.name }))} wide onValueChange={value => {
        const preset = presets.find(row => row.name === value);
        if (!preset) return;
        setSelection(preset.name);
        setName(preset.name);
        setMessage("");
        onApply(preset.scoring);
      }}/>}
    {canWrite && <div className={styles.field} data-wide="true">
      <StudioEditorField label="Preset name" hint="Save these scoring rules for other events in this game.">
        <input value={name} maxLength={80} onChange={input => { setName(input.target.value); setMessage(""); }} disabled={busy}/>
      </StudioEditorField>
      <StudioEditorButton disabled={busy || !name.trim() || !validCompetitionScoring(scoring)} onClick={() => void save()}>
        {existing ? "Update preset" : "Save preset"}
      </StudioEditorButton>
      {message && <p role="status">{message}</p>}
      {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    </div>}
    {!canWrite && error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </>;
}
