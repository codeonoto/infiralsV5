import { normalizeTeamCountry } from "./team-nationality";
import type { EventArchiveTeam,GameId } from "./types";
import type { StudioDocument } from "./studio-model";
export type StudioTeamSource={id:string;name:string;game:GameId;endsOn:string;teams:EventArchiveTeam[];statistics?:{teams:{teamId:string;played:number;wins:number;eliminations:number;points:number}[];players:{playerId:string;teamId:string;name:string;played:number;eliminations:number}[]}};
const normalize=(s:string)=>s.trim().toLowerCase().replace(/[^a-z0-9]/g,"");
export function existingStudioTeam(teams:EventArchiveTeam[],team:EventArchiveTeam){return teams.some(t=>t.id===team.id||normalize(t.name)===normalize(team.name));}
export function importStudioTeams(d:StudioDocument,teams:EventArchiveTeam[],copyRoster:boolean){
  const registered=d.event.archive!.teams;let added=0;
  for(const team of teams){
    if(existingStudioTeam(registered,team))continue;
    if(registered.length>=100)throw Error("An event can contain up to 100 registered teams.");
    const usedPlayers=new Set(registered.flatMap(t=>t.roster.map(p=>p.id)));
    registered.push({...structuredClone(team),entityId:team.entityId??team.id,seed:registered.length+1,seedLabel:"Registered",prizeInr:0,finalRank:undefined,qualifications:[],roster:copyRoster?team.roster.map(p=>({...p,entityId:p.entityId??p.id,id:usedPlayers.has(p.id)?crypto.randomUUID():p.id})):[]});added++;
  }
  return added;
}
export function parseStudioTeamImport(text:string):EventArchiveTeam[]{
  const parsed=JSON.parse(text),rows=Array.isArray(parsed)?parsed:parsed?.event?.archive?.teams??parsed?.teams;
  if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error("Upload a JSON team list or a Studio event export with 1–100 teams.");
  return rows.map((t,i)=>{
    if(!t||typeof t.name!=="string"||!t.name.trim()||t.name.length>180||typeof t.code!=="string"||!t.code.trim()||t.code.length>12)throw Error("Each imported team needs a name and a short code of up to 12 characters.");
    if(t.countryCode!==undefined&&!normalizeTeamCountry(t.countryCode))throw Error("Choose a valid nationality for each imported team.");
    const logo=typeof t.logoSrc==="string"?t.logoSrc:"";
    if(logo&&(!logo.startsWith("/")||logo.startsWith("//")||/[\\\u0000-\u001f]/.test(logo)))throw Error("Team logos must use a site asset path.");
    if(t.roster!==undefined&&(!Array.isArray(t.roster)||t.roster.length>30))throw Error("Each team can have up to 30 roster members.");
    const roster=(t.roster??[]).map((p:Record<string,unknown>)=>{
      if(!p||typeof p.name!=="string"||!p.name.trim()||p.name.length>100)throw Error("Each roster member needs a valid name.");
      return {id:typeof p.id==="string"&&p.id?p.id:crypto.randomUUID(),entityId:typeof p.entityId==="string"?p.entityId:undefined,name:p.name,role:typeof p.role==="string"?p.role:"Player",isIgl:p.isIgl===true,isStaff:p.isStaff===true};
    });
    if(roster.filter((p:{isIgl:boolean})=>p.isIgl).length>1)throw Error("A team can have only one IGL.");
    return {id:typeof t.id==="string"&&t.id?t.id:crypto.randomUUID(),entityId:typeof t.entityId==="string"?t.entityId:undefined,name:t.name.trim(),code:t.code.trim(),countryCode:normalizeTeamCountry(t.countryCode),logoSrc:logo,seed:i+1,seedLabel:"Registered",prizeInr:0,qualifications:[],roster};
  });
}
