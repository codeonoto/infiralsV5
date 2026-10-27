import type {StudioDocument} from "./studio-model";
import {validateStudioDocument} from "./studio-model";
import {applyStudioMatch} from "./studio-match-operations";

const columns=["matchId","teamId","playerId","rank","eliminations","bonus","damage","knocks","assists"];
export const csvCell=(v:unknown)=>`"${String(v??"").replaceAll('"','""')}"`;
export function matchCsv(d:StudioDocument){
  const rows=d.matches.flatMap(m=>[...m.results.map(r=>[m.id,r.teamId,"",r.rank,r.eliminations,r.bonus,"","",""]),...(m.playerResults??[]).map(p=>[m.id,p.teamId,p.playerId,"",p.eliminations,"",p.damage,p.knocks,p.assists])]);
  return [columns,...rows].map(r=>r.map(csvCell).join(",")).join("\r\n");
}
function parse(text:string){
  const rows:string[][]=[];let row:string[]=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===","&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell="";}else cell+=c;}
  if(quoted)throw Error("Close every quoted CSV cell.");row.push(cell);if(row.some(Boolean))rows.push(row);return rows;
}
export function prepareMatchCsv(d:StudioDocument,text:string){
  if(text.length>15*1024*1024)throw Error("Use a CSV smaller than 15 MB.");
  const rows=parse(text.replace(/^\uFEFF/,"")),header=rows.shift();if(JSON.stringify(header)!==JSON.stringify(columns))throw Error("Keep the exported CSV columns unchanged.");
  const next=structuredClone(d),touched=new Set<string>(),seen=new Set<string>();
  const number=(v:string)=>{if(v==="")return null;if(!/^\d+$/.test(v))throw Error("CSV statistics must be whole non-negative numbers or empty.");return Number(v);};
  for(const row of rows){if(row.length!==columns.length)throw Error("Check the CSV column count.");const [matchId,teamId,playerId]=row,key=[matchId,teamId,playerId].join(":");if(seen.has(key))throw Error("Duplicate CSV identity.");seen.add(key);const m=next.matches.find(m=>m.id===matchId);if(!m)throw Error("CSV match IDs must exist in this event. Add matches first.");
    const team=next.event.archive!.teams.find(t=>t.id===teamId),result=m.results.find(r=>r.teamId===teamId);if(!team||!result)throw Error("CSV teams must belong to the match lobby.");
    touched.add(matchId);
    if(playerId){if(!team.roster.some(p=>p.id===playerId&&!p.isStaff))throw Error("Choose a registered player, not staff.");const value={teamId,playerId,eliminations:number(row[4]),damage:number(row[6]),knocks:number(row[7]),assists:number(row[8])};m.playerResults??=[];const index=m.playerResults.findIndex(p=>p.playerId===playerId);if(index<0)m.playerResults.push(value);else m.playerResults[index]=value;}
    else {result.rank=number(row[3]);result.eliminations=number(row[4]);result.bonus=number(row[5])??0;}
  }
  if(!touched.size)throw Error("Add match rows to the CSV.");
  for(const id of touched){const m=next.matches.find(m=>m.id===id)!;applyStudioMatch(next,m);}
  if([...touched].some(id=>{const m=next.matches.find(m=>m.id===id)!;return m.number<=(next.event.archive!.stages.find(s=>s.id===m.stageId)?.baseline?.throughMatch??0);} ))throw Error("These matches are covered by verified stage totals. Import revised totals or reconstruct every covered scorecard first.");
  const errors=validateStudioDocument(next);if(errors.length)throw Error(errors.join(" "));
  return {document:next,count:touched.size};
}
