import { esportsGames,type GameId } from "./types";
import { safeNewsImage } from "./newsroom";
export type RankingKind="teams"|"players";
export type RankingRow={id:string;rank:number;name:string;team:string;points:number;metrics:{label:string;value:string}[];photo?:string;photoPosition?:string;photoSource?:string;photoCredit?:string;locked?:boolean};
export type RankingBoard={id:string;game:GameId;kind:RankingKind;system:string;season:string;sourceUrl:string;sourceLabel:string;asOf:string;fetchedAt:string;rows:RankingRow[]};
export type RankingRecord={id:string;draft:RankingBoard;published:RankingBoard|null;publishedAt:string|null};
export type RankingsDocument={version:1;boards:RankingRecord[]};
export const emptyRankings=():RankingsDocument=>({version:1,boards:[]});
export function newRankingBoard(game:GameId,kind:RankingKind):RankingBoard{return {id:game+"-"+kind,game,kind,system:"",season:"2026",sourceUrl:"",sourceLabel:"",asOf:"",fetchedAt:"",rows:[]};}
export function rankingErrors(value:unknown):string[]{
 if(!value||typeof value!=="object")return ["Ranking data is missing."];
 const d=value as RankingsDocument;if(d.version!==1||!Array.isArray(d.boards)||d.boards.length>100)return ["Unsupported ranking data."];
 const errors:string[]=[];
 if(new Set(d.boards.map(r=>r.id)).size!==d.boards.length)errors.push("Use unique ranking board IDs.");
 for(const record of d.boards){if(!/^[a-z0-9-]{3,96}$/.test(record.id))errors.push("Invalid board ID.");for(const b of [record.draft,record.published].filter(Boolean) as RankingBoard[]){
  if(b.id!==record.id||!esportsGames.some(g=>g.id===b.game)||!["teams","players"].includes(b.kind))errors.push("Choose a valid game and ranking type.");
  for(const text of [b.system,b.season,b.sourceLabel,b.asOf,b.fetchedAt])if(typeof text!=="string"||text.length>250)errors.push("Check ranking labels.");
  if(b.asOf&&(!/^\d{4}-\d{2}-\d{2}$/.test(b.asOf)||!Number.isFinite(Date.parse(b.asOf))||new Date(b.asOf).toISOString().slice(0,10)!==b.asOf))errors.push("Choose a valid source date.");
  try{const url=new URL(b.sourceUrl);if(url.protocol!=="https:"||url.username||url.password)throw Error();}catch{if(b.sourceUrl)errors.push("Use an HTTPS source URL.");}
  if(!Array.isArray(b.rows)||b.rows.length>1000){errors.push("Use at most 1,000 ranking rows.");continue;}
  if(new Set(b.rows.map(r=>r.id)).size!==b.rows.length||new Set(b.rows.map(r=>r.rank)).size!==b.rows.length)errors.push("Ranking IDs and places must be unique.");
  for(const r of b.rows){if(!/^[a-zA-Z0-9_-]{1,120}$/.test(r.id)||!Number.isInteger(r.rank)||r.rank<1||r.rank>10000||typeof r.name!=="string"||!r.name.trim()||r.name.length>160||typeof r.team!=="string"||r.team.length>160||!Number.isFinite(r.points)||r.points<0||r.points>1e12)errors.push("Check ranking names, places and points.");
   if(r.photo&&!safeNewsImage(r.photo))errors.push("Use an uploaded ranking photo.");
   if(r.photoPosition&&!/^\d{1,3}% \d{1,3}%$/.test(r.photoPosition))errors.push("Choose a valid photo position.");
   if(!Array.isArray(r.metrics)||r.metrics.length>12||r.metrics.some(m=>typeof m.label!=="string"||m.label.length>100||typeof m.value!=="string"||m.value.length>150))errors.push("Check ranking metric labels and values.");
  }
 }}return [...new Set(errors)];
}
export function rankingPublishErrors(board:RankingBoard):string[]{return [...rankingErrors({version:1,boards:[{id:board.id,draft:board,published:null,publishedAt:null}]}),...(!board.rows.length||!board.system.trim()||!board.sourceLabel.trim()||!board.sourceUrl||!board.asOf?["Add rankings, a ranking system, source and source date before publishing."]:[])];}
export function mergeRankingImport(previous:RankingBoard,incoming:RankingBoard):RankingBoard{
 const old=new Map(previous.rows.map(row=>[row.id,row]));
 return {...incoming,rows:incoming.rows.map(row=>{const saved=old.get(row.id);return saved?{...row,...(saved.locked?{name:saved.name,team:saved.team,points:saved.points,metrics:saved.metrics,locked:true}:{}),photo:saved.photo,photoPosition:saved.photoPosition,photoSource:saved.photoSource,photoCredit:saved.photoCredit}:row;})};
}
export function rankingPage(rows:RankingRow[],page:number,query=""):RankingRow[]{const term=query.trim().toLowerCase();return [...rows].sort((a,b)=>a.rank-b.rank).filter(row=>!term||(row.name+" "+row.team).toLowerCase().includes(term)).slice(page*10,page*10+10);}
