import type { StudioDocument, StudioMatch, StudioResult } from "./studio-model";
import { studioFeedEnabled,studioFeedBadgeEnabled } from "./studio-live-feed";

const identity=(value:string)=>value.trim().toLocaleLowerCase().replace(/\s+/g," ");
function splitRow(line:string,delimiter:string){
  const cells:string[]=[];let value="",quoted=false;
  for(let i=0;i<line.length;i++){
    if(line[i]==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
    else if(line[i]===delimiter&&!quoted){cells.push(value.trim());value="";}else value+=line[i];
  }
  cells.push(value.trim());return cells;
}
/** Exact names/codes only. Partial spreadsheet pastes never erase untouched teams. */
export function parseStudioResults(text:string,document:StudioDocument,match:StudioMatch):{rows:StudioResult[];errors:string[]}{
  const lines=text.trim().split(/\r?\n/).filter(l=>l.trim());
  if(!lines.length)return {rows:[],errors:["Paste team, placement and eliminations columns."]};
  const delimiter=lines[0].includes("\t")?"\t":",";
  const cells=lines.map(l=>splitRow(l,delimiter));
  const header=identity(cells[0][0]);if(["team","team name","code"].includes(header))cells.shift();
  const rows:StudioResult[]=[],errors:string[]=[];
  for(const [index,row] of cells.entries()){
    const candidates=document.event.archive!.teams.filter(t=>[t.name,t.code,t.id].some(n=>identity(n)===identity(row[0])));
    if(candidates.length!==1){errors.push(`Row ${index+1}: team “${row[0]}” is unknown or ambiguous.`);continue;}
    const team=candidates[0];
    if(!match.results.some(r=>r.teamId===team.id)){errors.push(`${team.name} is not in this match lobby.`);continue;}
    if(rows.some(r=>r.teamId===team.id)){errors.push(`${team.name} appears more than once.`);continue;}
    if(row.length<3||!/^\d+$/.test(row[1])||!/^\d+$/.test(row[2])||row[3]&&!/^\d+$/.test(row[3])){errors.push(`Row ${index+1}: use whole numbers for placement, eliminations and bonus.`);continue;}
    const rank=Number(row[1]),eliminations=Number(row[2]),bonus=Number(row[3]||0);
    if(rank<1||rank>match.expectedTeams||eliminations>200||bonus>1000){errors.push(`Row ${index+1}: a result is outside the allowed range.`);continue;}
    rows.push({teamId:team.id,rank,eliminations,bonus});
  }
  const merged=match.results.map(r=>rows.find(n=>n.teamId===r.teamId)??r),ranks=merged.flatMap(r=>r.rank===null?[]:[r.rank]);
  if(new Set(ranks).size!==ranks.length)errors.push("Placements conflict with another team in the match.");
  return {rows,errors};
}

export function resultsCsv(document:StudioDocument,match:StudioMatch){
  const quote=(value:string|number|null)=>`"${String(value??"").replaceAll('"','""')}"`;
  return ["Team,Placement,Eliminations,Bonus",...match.results.map(r=>[document.event.archive!.teams.find(t=>t.id===r.teamId)?.name??r.teamId,r.rank,r.eliminations,r.bonus].map(quote).join(","))].join("\n");
}

export type StudioChange={label:string;before:string;after:string};
export function studioChanges(before:StudioDocument|null|undefined,after:StudioDocument):StudioChange[]{
  if(!before)return [{label:"Event",before:"Not published",after:after.event.name},{label:"Show on Live Feed",before:"Not published",after:studioFeedEnabled(after)?"Yes":"No"},{label:"Show live badge",before:"Not published",after:studioFeedBadgeEnabled(after)?"Yes":"No"}];
  const changes:StudioChange[]=[];
  const add=(label:string,a:unknown,b:unknown)=>{if(JSON.stringify(a)!==JSON.stringify(b))changes.push({label,before:String(a??"—"),after:String(b??"—")});};
  add("Show on Live Feed",studioFeedEnabled(before)?"Yes":"No",studioFeedEnabled(after)?"Yes":"No");
  add("Show live badge",studioFeedBadgeEnabled(before)?"Yes":"No",studioFeedBadgeEnabled(after)?"Yes":"No");
  add("Live Feed stage",before.event.archive?.stages.find(s=>s.id===(before.liveFeed?.stageId??before.stageId))?.name,after.event.archive?.stages.find(s=>s.id===(after.liveFeed?.stageId??after.stageId))?.name);
  add("Event name",before.event.name,after.event.name);add("Event status",before.status,after.status);add("Current stage",before.event.archive?.stages.find(s=>s.id===before.stageId)?.name,after.event.archive?.stages.find(s=>s.id===after.stageId)?.name);
  add("Starts",before.event.startsOn,after.event.startsOn);add("Ends",before.event.endsOn,after.event.endsOn);add("Prize pool",before.event.prizePool,after.event.prizePool);
  add("Venue",before.event.checkpoint.venue,after.event.checkpoint.venue);add("Description",before.event.coverageNote,after.event.coverageNote);add("Organizers",before.event.archive?.organizers.join(", "),after.event.archive?.organizers.join(", "));
  for(const key of ["bannerSrc","cardBannerSrc","logoSrc","bannerPosition","bannerBackground","cardBannerBackground","logoBackground"] as const)if(before.event[key]!==after.event[key])changes.push({label:key==="bannerSrc"?"Event banner":key==="logoSrc"?"Event logo":"Image adjustment",before:"Previous artwork",after:"Updated artwork"});
  if(JSON.stringify(before.artwork)!==JSON.stringify(after.artwork))changes.push({label:"Image adjustments",before:"Previous settings",after:"Updated settings"});
  add("Map pool",before.event.archive?.maps.join(", "),after.event.archive?.maps.join(", "));add("Tie-break order",before.tieBreakers?.join(" → "),after.tieBreakers?.join(" → "));
  add("Results source",before.sourceUrl,after.sourceUrl);
  for(const match of after.matches){
    const old=before.matches.find(m=>m.id===match.id);
    if(!old){changes.push({label:`Match ${match.number}`,before:"Not scheduled",after:`${match.map||"Map pending"} · ${match.status}`});continue;}
    add(`Match ${match.number} status`,old.status,match.status);add(`Match ${match.number} map`,old.map,match.map);
    for(const r of match.results){const previous=old.results.find(p=>p.teamId===r.teamId),team=after.event.archive!.teams.find(t=>t.id===r.teamId)?.code??r.teamId;
      add(`M${match.number} · ${team} placement`,previous?.rank,r.rank);add(`M${match.number} · ${team} eliminations`,previous?.eliminations,r.eliminations);add(`M${match.number} · ${team} bonus`,previous?.bonus,r.bonus);
    }
    for(const r of old.results.filter(r=>!match.results.some(n=>n.teamId===r.teamId)))changes.push({label:`M${match.number} lobby`,before:before.event.archive!.teams.find(t=>t.id===r.teamId)?.name??r.teamId,after:"Removed"});
    for(const p of match.playerResults??[]){const previous=old.playerResults?.find(r=>r.playerId===p.playerId),name=after.event.archive!.teams.find(t=>t.id===p.teamId)?.roster.find(r=>r.id===p.playerId)?.name??"Player";for(const key of ["eliminations","damage","knocks","assists"] as const)add(`M${match.number} · ${name} ${key}`,previous?.[key],p[key]);}
  }
  for(const stage of after.event.archive!.stages){const previous=before.event.archive!.stages.find(s=>s.id===stage.id);if(!previous){changes.push({label:"Stage",before:"Not scheduled",after:stage.name});continue;}add(stage.name+" start",previous.startsOn,stage.startsOn);add(stage.name+" end",previous.endsOn,stage.endsOn);add(stage.name+" match count",previous.matchCount,stage.matchCount);add("Stage name",previous.name,stage.name);}
  for(const stage of after.event.archive!.stages){const previous=before.event.archive!.stages.find(s=>s.id===stage.id);for(const key of ["teamIds","groups","lobbies","days","smash","advancement","baseline"] as const)if(JSON.stringify(previous?.[key])!==JSON.stringify(stage[key]))changes.push({label:`${stage.name} · ${key}`,before:previous?.[key]?"Previous configuration":"Not configured",after:stage[key]?"Updated configuration":"Removed"});}
  for(const m of before.matches.filter(m=>!after.matches.some(n=>n.id===m.id)))changes.push({label:`Match ${m.number}`,before:m.map,after:"Removed"});
  if(JSON.stringify(before.event.archive?.teams)!==JSON.stringify(after.event.archive?.teams))changes.push({label:"Teams & rosters",before:`${before.event.archive!.teams.length} teams`,after:`${after.event.archive!.teams.length} teams · updated`});
  if(JSON.stringify(before.event.awards)!==JSON.stringify(after.event.awards))changes.push({label:"Player awards",before:`${before.event.awards.length} awards`,after:`${after.event.awards.length} awards · updated`});
  if(JSON.stringify(before.event.podium)!==JSON.stringify(after.event.podium))changes.push({label:"Podium",before:"Previous selection",after:"Updated selection"});
  if(JSON.stringify(before.event.checkpoint.broadcasts)!==JSON.stringify(after.event.checkpoint.broadcasts))changes.push({label:"Broadcasts",before:`${before.event.checkpoint.broadcasts.length} streams`,after:`${after.event.checkpoint.broadcasts.length} streams`});
  if(JSON.stringify(before.event.archive?.placementPoints)!==JSON.stringify(after.event.archive?.placementPoints))changes.push({label:"Scoring",before:"Previous placement points",after:"Updated placement points"});
  return changes;
}

export {youtubeVideoId} from "./youtube";

export function newStudioDocument(base:StudioDocument,input:{id:string;name:string;startsOn:string;endsOn:string;copyTeams:boolean}):StudioDocument{
  const d=structuredClone(base),id=input.id,stageId=id+"-stage-1",logo=`/assets/esports/games/${base.event.game==="bgmi"?"bgmi.webp":base.event.game==="pubgm"?"pubg.webp":"free-fire.webp"}`;
  d.event={...d.event,id,slug:id,name:input.name,startsOn:input.startsOn,endsOn:input.endsOn,status:"Ongoing",logoSrc:logo,bannerSrc:logo,bannerKind:"logo",bannerAlt:input.name,bannerPosition:"center",prizePool:"Not announced",prizePoolInr:0,teamPrizePoolInr:0,awardPrizePoolInr:0,podium:[],awards:[],honoraryAwards:[],teamAwards:[],organizers:[],coverageNote:"",news:[],championRush:undefined,listingTags:d.event.listingTags?.filter(t=>t.kind==="game")};
  d.status="upcoming";d.stageId=stageId;d.matches=[];d.liveUntil=null;d.liveFeed={enabled:false,stageId,showLiveBadge:false};d.podiumVerified=false;d.awardsVerified=false;d.scheduleVerified=false;d.sourceUrl="";d.note="";
  d.event.archive={...d.event.archive!,id,organizers:[],partners:[],sources:[],matches:[],players:[],playerTotals:undefined,teamPrizes:[],finalsRoutes:[],teams:input.copyTeams?d.event.archive!.teams.map(t=>({...t,roster:[],qualifications:[],finalRank:undefined,prizeInr:0})):[],stages:[{id:stageId,name:"Stage 1",startsOn:input.startsOn,endsOn:input.endsOn,teamCount:null,matchCount:null,rules:[],groups:[]}]};
  d.event.checkpoint={...d.event.checkpoint,id,event:input.name,fullName:input.name,stage:"Stage 1",venue:"",stageStartsOn:input.startsOn,stageEndsOn:input.endsOn,stageMatchCount:0,day:1,date:input.startsOn,completedMatches:0,standingsAfter:0,standingsDay:1,standingsDate:input.startsOn,teams:[],matches:[],broadcasts:[],broadcastLinks:[],pastDays:[],qualificationStages:[],sources:[],smashRule:{enabled:false,enabledFromDay:2,thresholdAfterMatch:6,thresholdOffset:10,finalMatch:18}};
  delete d.event.checkpoint.verifiedOn;delete d.event.checkpoint.provider;
  delete d.event.trailerUrl;delete d.event.trailers;
  delete d.event.datesLabel;
  delete d.event.logoBackground;delete d.artwork;delete d.event.cardBannerSrc;delete d.event.bannerBackground;delete d.event.cardBannerBackground;delete d.eventPlan;delete d.event.plannedCounts;delete d.event.statusBadge;delete d.event.customTags;
  return d;
}
