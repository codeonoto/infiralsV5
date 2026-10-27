import "server-only";
import type { PreviewData } from "./types";
import { valorantPreview } from "./valorant-preview";

// Only the existing sourced checkpoint is retained. Other games use the shared empty feed.
export const previewData: PreviewData = {
  valorant: valorantPreview,
  events: [{ id:"valorant-live", game:"valorant", name:valorantPreview.event, stage:valorantPreview.stage, status:"Live", scope:"Global", category:"Official", time:valorantPreview.timeIST, map:"Lotus · Map 3 of 5 · Halftime 7–5", teams:2, sides:valorantPreview.sides, score:valorantPreview.score, checkpointDate:valorantPreview.date }],
  standings: [],
  archive: [],
};
