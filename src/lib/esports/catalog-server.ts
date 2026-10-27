import "server-only";
import { cache } from "react";
import type { CompletedEsportsEvent,ScheduledEsportsEvent } from "./types";
import { publicStudioSnapshot } from "./studio-server";
export const completedCatalogEvents=cache(async():Promise<CompletedEsportsEvent[]>=> (await publicStudioSnapshot()).catalog.filter(event=>!event.scheduled));
export const catalogScheduledEvents=cache(async():Promise<ScheduledEsportsEvent[]>=> (await publicStudioSnapshot()).catalog.flatMap(event=>event.scheduled?[event.scheduled]:[]));
export const catalogOngoingRecords=cache(async():Promise<CompletedEsportsEvent[]>=> (await publicStudioSnapshot()).catalog.filter(event=>event.scheduled&&event.checkpoint).map(event=>{const {scheduled,...record}=event;void scheduled;return record;}));
