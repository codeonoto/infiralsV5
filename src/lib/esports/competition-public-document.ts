import type { Competition } from "./competition";
import { competitionPublicAwards } from "./competition-roster";

/** The source file and crop controls are Studio fields. The rendered photo is public. */
export function competitionPublicDocument(event: Competition): Competition {
  const hasPodiumArtwork = event.podium?.some(place => place.editorArtwork);
  const awards = competitionPublicAwards(event);
  const hasAwardArtwork = awards.some(award => award.editorArtwork);
  if (!hasPodiumArtwork && !hasAwardArtwork && !event.media?.editorArtwork && !event.importReceipts &&
      awards.length === (event.awards?.length ?? 0)) return event;
  const input = { ...event, awards: hasAwardArtwork ? awards.map(award => {
    const published = { ...award };
    delete published.editorArtwork;
    return published;
  }) : awards };
  delete input.importReceipts;
  if (input.media?.editorArtwork) {
    input.media = { ...input.media };
    delete input.media.editorArtwork;
  }
  if (hasPodiumArtwork) input.podium = event.podium?.map(place => {
    const published = { ...place };
    delete published.editorArtwork;
    return published;
  });
  return input;
}
