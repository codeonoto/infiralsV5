"use client";

import { useState } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionPodiumFinish } from "@/lib/esports/competition";
import { studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import { competitionStageBoards } from "@/lib/esports/competition-standings";
import { EsportsArtworkImage } from "../esports-artwork-image";
import { StudioDialog } from "./studio-dialog";
import { StudioImageField } from "./studio-image-field";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorField } from "./studio-editor-ui";
import styles from "./studio-competition-editor.module.css";

const positionLabels = { 1: "Champions", 2: "1st runner-up", 3: "2nd runner-up" };

export function StudioPodiumArtwork({ event, onChange, locked, container }: {
  event: Competition; onChange: (podium: CompetitionPodiumFinish[]) => void; locked: boolean; container: HTMLElement | null;
}) {
  const [editing, setEditing] = useState<CompetitionPodiumFinish | null>(null);
  const stageId = event.lifecycle?.stageId ?? event.stages.at(-1)?.id;
  const finalBoard = stageId ? competitionStageBoards(event, stageId).find(board => !board.lobby && !board.scorecardsOnly) : undefined;
  const records = event.podium ?? [];
  const places = ([1, 2, 3] as const).flatMap(rank => {
    const current = records.find(place => place.rank === rank);
    if (current) return [current];
    const row = finalBoard?.rows.find(row => row.rank === rank);
    const payouts = event.prizeBreakdown?.payouts?.filter(payout => payout.place === rank && (!payout.teamId || payout.teamId === row?.teamId));
    const prize = payouts?.find(payout => payout.stageId === stageId) ?? payouts?.find(payout => !payout.stageId);
    return row && prize ? [{ id: `${event.id}-podium-${rank}`, rank, teamId: row.teamId, prizeInr: prize.amount }] : [];
  });
  if (!places.length || event.status !== "completed") return null;

  const teamName = (id: string) => event.teams.find(team => team.id === id)?.name ?? id;
  return <>
    <StudioEditorCard title="Podium artwork"><StudioEditorCardGrid>{places.map(place => <StudioEditorCard key={place.id} title={positionLabels[place.rank]}>
      {place.photoSrc && <EsportsArtworkImage src={place.photoSrc} alt="" width={400} height={225} className={styles.awardPhoto}/>}
      <strong>{teamName(place.teamId)}</strong>
      <StudioEditorButton disabled={locked} aria-label={`Edit ${positionLabels[place.rank]} photo`} onClick={() => setEditing(place)}>
        <PencilSimpleIcon size={16} aria-hidden="true"/>Edit artwork
      </StudioEditorButton>
    </StudioEditorCard>)}</StudioEditorCardGrid></StudioEditorCard>
    {editing && <StudioDialog title={`Edit ${positionLabels[editing.rank]} photo`} container={container} onClose={() => setEditing(null)}
      applyLabel="Apply artwork" disabled={locked} onApply={() => {
        onChange([...records.filter(place => place.rank !== editing.rank), editing].sort((a, b) => a.rank - b.rank));
        setEditing(null);
      }}>
      <StudioEditorCard title={teamName(editing.teamId)}>
        <StudioImageField label="Podium photo" kind="podium" eventId={event.id} game={event.game} value={editing.photoSrc}
          artwork={editing.editorArtwork} background={editing.photoBackground} disabled={locked} onChange={(src, artwork) => {
            setEditing(current => current && { ...current, photoSrc: src || undefined, editorArtwork: artwork,
              photoKind: src ? "photo" : undefined, photoPosition: src ? "center" : undefined,
              photoComposed: Boolean(src), playerPhotos: undefined,
              photoBackground: artwork ? studioImageBackgrounds[artwork.views.podium?.background ?? "none"] : undefined });
          }}/>
        <StudioEditorField label="Image description" hint="Describe the photo for people using a screen reader.">
          <input value={editing.photoAlt ?? ""} maxLength={180} onChange={input => setEditing({ ...editing, photoAlt: input.target.value || undefined })}/>
        </StudioEditorField>
      </StudioEditorCard>
    </StudioDialog>}
  </>;
}
