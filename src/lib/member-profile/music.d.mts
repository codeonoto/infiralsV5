export type MusicSelection = { kind: string; id: string };
export function validMusic(value: unknown): value is MusicSelection;
export function musicURL(value: MusicSelection | null | undefined): string;
export function musicReference(input: string): (MusicSelection & {url: string}) | null;
