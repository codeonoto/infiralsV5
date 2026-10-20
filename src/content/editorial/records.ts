import "server-only";
import type { ContentRecord } from "@/lib/content/schema";
import { bmsd2026Story } from "./c4-news";
import { minecraftPilot, obsPilot } from "./c3-pilots";
import { pluginGuide, youtubeGuide, tournamentGuide, practiceGuide } from "./c3-guides";

// Private C3 drafts. Editorial approval and release are separate, unset decisions.
// C1 fixture content never enters this registry.
export const draftContentRecords: ContentRecord[] = [minecraftPilot, pluginGuide, obsPilot, youtubeGuide, tournamentGuide, practiceGuide, bmsd2026Story];


export { publishedRecords as contentRecords } from "./published-20261020";
