"use client";

import { useState } from "react";
import type { ImportedEventRecord } from "@/lib/esports/competition";
import { esportsGames, type GameId } from "@/lib/esports/types";
import { EsportsSelect } from "../esports-select";
import { StudioDateField } from "./studio-date-field";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorField, StudioEditorFields, StudioEditorNotice } from "./studio-editor-ui";

export function StudioCreateCompetition({ games, initialGame, container, onClose, onCreated }: {
  games: GameId[]; initialGame: GameId; container: HTMLElement | null;
  onClose: () => void; onCreated: (record: ImportedEventRecord) => void;
}) {
  const [event, setEvent] = useState({ name: "", game: initialGame, startsOn: "", endsOn: "", organizer: "", source: "", evidence: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const missing = !event.name.trim() || !event.startsOn || !event.endsOn || !event.source.trim() || !event.evidence.trim();
  function update<K extends keyof typeof event>(field: K, value: (typeof event)[K]) {
    setEvent(current => ({ ...current, [field]: value }));
    setError("");
  }
  async function create() {
    if (busy || missing) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/esports/imported-events", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", event }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onCreated(result.record);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the event.");
    } finally { setBusy(false); }
  }
  return <StudioDialog title="New event" container={container} onClose={() => { if (!busy) onClose(); }}
    applyLabel={busy ? "Creating…" : "Create draft"} disabled={busy || missing} onApply={() => void create()}>
    <StudioEditorFields>
      <StudioEditorField label="Event name"><input value={event.name} maxLength={180} disabled={busy} onChange={input => update("name", input.target.value)}/></StudioEditorField>
      <EsportsSelect label="Game" value={event.game} disabled={busy} onValueChange={value => update("game", value as GameId)}
        options={esportsGames.filter(game => games.includes(game.id)).map(game => ({ value: game.id, label: game.label }))}/>
      <StudioDateField label="Start date" value={event.startsOn} max={event.endsOn || undefined} onChange={value => update("startsOn", value)} required/>
      <StudioDateField label="End date" value={event.endsOn} min={event.startsOn || undefined} onChange={value => update("endsOn", value)} required/>
      <StudioEditorField label="Organizer"><input value={event.organizer} maxLength={300} disabled={busy} onChange={input => update("organizer", input.target.value)}/></StudioEditorField>
      <StudioEditorField label="Official source"><input type="url" value={event.source} disabled={busy} onChange={input => update("source", input.target.value)}/></StudioEditorField>
      <StudioEditorField label="Event announcement" hint="Paste the lines from the source that confirm this event and its dates." wide>
        <textarea value={event.evidence} maxLength={2000} rows={3} disabled={busy} onChange={input => update("evidence", input.target.value)}/>
      </StudioEditorField>
    </StudioEditorFields>
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
  </StudioDialog>;
}
