import "server-only";
import type { GameId } from "./types";
import { catalogOngoingRecords,catalogScheduledEvents } from "./catalog-server";
export const ongoingEventRecords=catalogOngoingRecords;
export const scheduledEventRecords=catalogScheduledEvents;
export async function scheduledEventRecord(id:string,game?:GameId){return (await scheduledEventRecords()).find(event=>event.id===id&&(!game||event.game===game));}
