"use client";

import { useEffect, useState } from "react";
import { defaultGameDisplay, hideableEventSections, type GameDisplaySettings } from "@/lib/esports/game-display";
import { gameProfiles } from "@/lib/esports/competition-validation.mjs";
import { esportsGames, type GameId } from "@/lib/esports/types";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorNotice, StudioEditorSection, StudioEditorToggle } from "./studio-editor-ui";

export function StudioGameSettings({ game, readOnly, onDirty }: { game: GameId; readOnly: boolean; onDirty: (dirty: boolean) => void }) {
  const name = esportsGames.find(option => option.id === game)!.label;
  const endpoint = `/api/admin/esports/game-settings?game=${game}`;
  const [saved, setSaved] = useState<GameDisplaySettings | null>(null);
  const [draft, setDraft] = useState(defaultGameDisplay);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const dirty = Boolean(saved && JSON.stringify(draft) !== JSON.stringify(saved));
  useEffect(() => { onDirty(dirty || busy); return () => onDirty(false); }, [dirty, busy, onDirty]);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(endpoint, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (controller.signal.aborted) return;
      setSaved(result.settings); setDraft(result.settings); setError("");
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [endpoint, reload]);

  async function save() {
    setBusy(true); setError(""); setSavedMessage("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, displayName: draft.displayName ?? "", winLabel: draft.winLabel ?? "" }) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      setSaved(result.settings); setDraft(result.settings); setSavedMessage("Game settings saved.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Game settings could not save."); }
    finally { setBusy(false); }
  }

  return <StudioEditorSection id="studio-game-settings" title={`${name} settings`} actions={saved && <>
    <StudioEditorButton disabled={busy || !dirty} onClick={() => { setDraft(saved); setError(""); setSavedMessage(""); }}>Discard changes</StudioEditorButton>
    <StudioEditorButton emphasis="primary" disabled={readOnly || busy || !dirty} onClick={() => void save()}>Save settings</StudioEditorButton>
  </>}>
    {error && <StudioEditorNotice error>{error} <StudioEditorButton disabled={busy} onClick={() => setReload(value => value + 1)}>Reload settings</StudioEditorButton></StudioEditorNotice>}
    {savedMessage && <StudioEditorNotice>{savedMessage}</StudioEditorNotice>}
    {!saved && !error && <StudioEditorNotice>Loading game settings…</StudioEditorNotice>}
    {saved && <>
      <StudioEditorCard title="Event display"><StudioEditorFields>
        <StudioEditorField label="Game label" hint="Appears in the shared event header and standings poster.">
          <input maxLength={80} placeholder={name} value={draft.displayName ?? ""} disabled={readOnly || busy}
            onChange={input => setDraft({ ...draft, displayName: input.target.value || null })}/>
        </StudioEditorField>
        {gameProfiles[game].format === "battle-royale" && <StudioEditorField label="Win column" hint="Appears in the shared standings and poster.">
          <input maxLength={20} placeholder={game === "ffmax" ? "Booyah" : "WWCD"} value={draft.winLabel ?? ""} disabled={readOnly || busy}
            onChange={input => setDraft({ ...draft, winLabel: input.target.value || null })}/>
        </StudioEditorField>}
      </StudioEditorFields></StudioEditorCard>
      <StudioEditorCard title="Event navigation">
        <p>Choose which sections can appear when the event has data. Existing section links still work.</p>
        <fieldset disabled={readOnly || busy}><legend>Visible sections</legend><StudioEditorFields>
          {hideableEventSections.map(([id, label]) => <StudioEditorToggle key={id} label={label} checked={!draft.hiddenSections.includes(id)}
            onChange={visible => setDraft({ ...draft, hiddenSections: visible ? draft.hiddenSections.filter(section => section !== id) : [...draft.hiddenSections, id] })}/>)}
        </StudioEditorFields></fieldset>
      </StudioEditorCard>
    </>}
  </StudioEditorSection>;
}
