export type JioSaavnResult = {id:string;kind:'jiosaavn_track'|'jiosaavn_playlist';title:string;artist:string;artwork:string|null;url:string|null;trackCount?:number;src?:string;duration?:number};
export type JioSaavnTrack = JioSaavnResult & {src:string;duration:number};
export type JioSaavnSelection = JioSaavnResult & {tracks:JioSaavnTrack[]};
export class JioSaavnError extends Error {status:number;retryAfter?:number;constructor(code:string,status?:number,retryAfter?:number);}
export function playableJioSaavnTrack(track:unknown):boolean;
export function searchJioSaavn(query:string,type?:string,fetcher?:typeof fetch):Promise<JioSaavnResult[]>;
export function getJioSaavnSelection(kind:string,id:string,fetcher?:typeof fetch):Promise<JioSaavnSelection>;
