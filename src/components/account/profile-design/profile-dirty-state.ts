import type {LibraryRecord} from "./profile-games-model";
export function snapshotKey(value:unknown):string {
  if (Array.isArray(value)) return "["+value.map(snapshotKey).join(",")+"]";
  if (value && typeof value === "object") return "{"+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+":"+snapshotKey(v)).join(",")+"}";
  return JSON.stringify(value) ?? "null";
}
export function libraryDraftKey(records:LibraryRecord[]) {
  return snapshotKey(records.map(r=>({gameId:r.gameId,libraryGroup:r.libraryGroup??null,platform:r.platform??null,username:r.username??"",provider:r.provider??"",mode:r.mode,status:r.status,hours:r.hours,completion:r.completion,rank:r.rank??"",favorite:Boolean(r.favorite)})));
}
