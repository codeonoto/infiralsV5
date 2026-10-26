import { hushPublishedRecord } from "./published-hush-20261023";
import { minecraftUpdatePublishedRecord } from "./published-minecraft-update-20261023";
import { valorantPublishedRecord } from "./published-valorant-20261023";
import "server-only";
import type { ContentRecord } from "@/lib/content/schema";
import { bmsd2026Story } from "./c4-news";
import { minecraftPilot, obsPilot } from "./c3-pilots";
import { pluginGuide, youtubeGuide, tournamentGuide, practiceGuide } from "./c3-guides";

// Private C3 drafts. Editorial approval and release are separate, unset decisions.
// C1 fixture content never enters this registry.
export const draftContentRecords: ContentRecord[] = [minecraftPilot, pluginGuide, obsPilot, youtubeGuide, tournamentGuide, practiceGuide, bmsd2026Story];


import { publishedRecords } from "./published-20261020";
import { mw4PublishedRecord } from "./published-mw4-20261022";
import { phantomPublishedRecord } from "./published-phantom-20261022";
import { pmgoPublishedRecords } from "./published-pmgo-20261023";
export const contentRecords: ContentRecord[] = [...publishedRecords, hushPublishedRecord, minecraftUpdatePublishedRecord, valorantPublishedRecord, mw4PublishedRecord, phantomPublishedRecord, ...pmgoPublishedRecords];
