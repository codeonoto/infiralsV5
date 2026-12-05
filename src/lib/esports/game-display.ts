import { eventSections, type EventSection } from "./event-sections";

export type GameDisplaySettings = { revision: number; displayName: string | null; winLabel: string | null; hiddenSections: EventSection[] };
export const defaultGameDisplay: GameDisplaySettings = { revision: 0, displayName: null, winLabel: null, hiddenSections: [] };
export const hideableEventSections = eventSections.filter(([section]) => section !== "overview");
