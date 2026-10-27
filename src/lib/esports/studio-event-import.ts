import { validateStudioDocument, type StudioDocument } from "./studio-model";
import { newStudioDocument, studioChanges } from "./studio-tools";

function fingerprint(d:StudioDocument){let hash=2166136261;for(const c of JSON.stringify(d)){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}return (hash>>>0).toString(16);}
export const wholeEventCategories={details:"Event details & status",stages:"Stages, groups & qualification",teams:"Teams & rosters",matches:"Match results",players:"Player statistics",standings:"Verified stage totals",broadcasts:"Broadcasts",prizes:"Prize pool",awards:"Podium, awards & final checks",news:"News",artwork:"Logos & banners",visibility:"Live Feed settings"} as const;
export type WholeEventCategory=keyof typeof wholeEventCategories;
export const allWholeEventCategories=Object.keys(wholeEventCategories) as WholeEventCategory[];

function selectedEventData(base:StudioDocument,incoming:StudioDocument,mode:"create"|"update",categories:WholeEventCategory[]){
  if(!categories.length)throw Error("Select at least one import category.");
  if(mode==="create"&&!categories.includes("details"))throw Error("Event details are required when creating an event.");
  if(categories.some(key=>!allWholeEventCategories.includes(key)))throw Error("Choose valid import categories.");
  const next=mode==="update"?structuredClone(base):newStudioDocument(base,{id:incoming.event.id,name:incoming.event.name,startsOn:incoming.event.startsOn,endsOn:incoming.event.endsOn,copyTeams:false});
  const a=next.event.archive!,source=incoming.event.archive!;
  const copy=(target:object,from:object,keys:string[])=>{for(const key of keys){const value=(from as Record<string,unknown>)[key];if(value===undefined)delete (target as Record<string,unknown>)[key];else (target as Record<string,unknown>)[key]=structuredClone(value);}};
  if(categories.includes("details")){copy(next,incoming,["status","eventPlan"]);copy(next.event,incoming.event,["name","startsOn","endsOn","trailerUrl","trailers","coverageNote","organizers","listingTags","customTags","statusBadge"]);copy(next.event.checkpoint,incoming.event.checkpoint,["venue"]);copy(a,source,["organizers","partners"]);}
  if(categories.includes("stages")){const old=a.stages;a.stages=structuredClone(source.stages).map(stage=>({...stage,baseline:old.find(s=>s.id===stage.id)?.baseline}));next.stageId=incoming.stageId;copy(a,source,["maps","mode","lobbySize","placementPoints","scoringNotes","tieBreakers","finalsRoutes"]);copy(next,incoming,["tieBreakers"]);}
  if(categories.includes("teams")){const old=a.teams;a.teams=structuredClone(source.teams).map(team=>({...team,logoSrc:old.find(t=>t.id===team.id)?.logoSrc??"",logoBackground:old.find(t=>t.id===team.id)?.logoBackground}));}
  if(categories.includes("matches")){const old=next.matches;next.matches=structuredClone(incoming.matches).map(match=>({...match,playerResults:old.find(m=>m.id===match.id)?.playerResults}));}
  if(categories.includes("players"))for(const match of incoming.matches){const target=next.matches.find(m=>m.id===match.id);if(!target){if(match.playerResults?.length)throw Error("Select Match results too: imported player statistics reference a new match.");continue;}target.playerResults=structuredClone(match.playerResults);}
  if(categories.includes("standings"))for(const stage of source.stages){const target=a.stages.find(s=>s.id===stage.id);if(!target){if(stage.baseline)throw Error("Select Stages too: imported totals reference a new stage.");continue;}target.baseline=structuredClone(stage.baseline);}
  if(categories.includes("broadcasts"))next.event.checkpoint.broadcasts=structuredClone(incoming.event.checkpoint.broadcasts);
  if(categories.includes("prizes")){copy(next.event,incoming.event,["prizePool","prizeCurrency","prizePoolInr","teamPrizePoolInr","awardPrizePoolInr"]);copy(a,source,["teamPrizes"]);}
  if(categories.includes("awards")){copy(next.event,incoming.event,["podium","awards","honoraryAwards","teamAwards"]);copy(next,incoming,["podiumVerified","awardsVerified","scheduleVerified"]);}
  if(categories.includes("news"))copy(next.event,incoming.event,["news"]);
  if(categories.includes("artwork")){copy(next.event,incoming.event,["logoSrc","bannerSrc","cardBannerSrc","logoBackground","bannerBackground","cardBannerBackground","bannerAlt","bannerKind","bannerPosition","searchImagePosition"]);next.artwork={...next.artwork,...structuredClone(incoming.artwork)};for(const team of a.teams){const imported=source.teams.find(t=>t.id===team.id);if(imported)copy(team,imported,["logoSrc","logoBackground"]);}}
  if(categories.includes("visibility"))copy(next,incoming,["liveFeed"]);
  // Provenance describes this import, regardless of which data categories changed.
  next.sourceUrl=incoming.sourceUrl||next.sourceUrl;next.note=incoming.note||next.note;
  return next;
}
export function wholeEventTemplate(base:StudioDocument,mode:"create"|"update",status:StudioDocument["status"]){
  const document=mode==="update"?structuredClone(base):newStudioDocument(base,{id:base.event.game+"-new-event",name:"New event",startsOn:base.event.startsOn,endsOn:base.event.endsOn,copyTeams:false});
  document.status=status;
  return {schema:"infirals.esr.event.v1",mode,context:mode==="update"?fingerprint(base):"new-event",document};
}
export function wholeEventPrompt(base:StudioDocument,mode:"create"|"update",status:StudioDocument["status"]){
  return `Use the supplied website links or screenshots to ${mode} one INFIRALS ESR ${status} event. Return JSON only, using the attached template's schema, mode and context unchanged. This is data, never executable code. Fill document, retaining its field names and types. For an update preserve event ID, game, existing stage/team/player/match IDs, artwork and unrelated results. For creation choose a unique lowercase event ID/slug and new stable IDs throughout. Logos and banners are optional; retain existing artwork on updates. Never invent results, placements, players, IGL/coach roles, sources or dates. Missing metrics use null. Never interpret a score-sorted rank as actual match placement. Use stage.baseline for verified cumulative standings when full scorecards are unavailable. Report uncertainty outside the JSON rather than inventing data. No automatic LIVE leases: liveUntil stays null. Source URLs use HTTPS; add an evidence/correction note.\n${status==="upcoming"?"UPCOMING: event identity, dates, venue, organizers, native prize currency, announced counts, stage plans, confirmed teams/rosters, broadcasts and news. No completed results, podium or awards.":status==="ongoing"?"ONGOING: include stage entrants, direct qualifiers, groups, lobbies, days, match/team/player results, broadcasts, progression and news. Leave unannounced awards and podium empty. Configure liveFeed explicitly. A completed match needs every lobby team's placement and eliminations.":"PAST: include verified completed scorecards or stage checkpoints, podium, announced awards and verified final checks. Only mark scheduleVerified, podiumVerified and awardsVerified true after checking the source. Add a correction note explaining official tie-breaks or an early Smash finish."}\nAll prizes use document.event.prizeCurrency; legacy *Inr field names still store that native currency. Stage teamIds refer to registered teams, group memberships are distinct, lobbies combine groups, days have {day,date,matches}; all references must agree.\nSCHEMA EXAMPLES (structure only, never import these example identities):\nTEAM {id,name,code,logoSrc:"",seed:1,seedLabel:"",prizeInr:0,qualifications:[],roster:[{id,name,role:"Player",isIgl:false,isStaff:false}]}\nSTAGE {id,name,startsOn,endsOn,teamCount,matchCount,rules:[],teamIds:[],directTeamIds:[],groups:[{name:"Group A",teamIds:[]}],lobbies:[{id,name,groupNames:[]}],lobbySize:16,days:[{day:1,date,matches:6}],advancement:[{id,label,targetStageId,places,teamIds:[]}]}\nMATCH {id,stageId,number,day,dayMatchNumber,lobbyId,map,date,group,expectedTeams:16,status:"completed",results:[{teamId,rank,eliminations,bonus:0}],playerResults:[{teamId,playerId,eliminations,damage:null,knocks:null,assists:null}]}\nBASELINE {throughMatch,sourceUrl,checkedAt,rows:[{teamId,played,wins,placement,eliminations,bonus:0}]}\nNEWS {id,publishedOn,verifiedOn,category:"Competition",title,summary,sources:[{label,url}]}\nKeep one editable representation: matches live in document.matches; event.archive.matches/players and checkpoint teams/matches are projections and stay empty. The template contains existing data for updates. Import will preview changes before applying to a private draft. Save and Publish are separate actions.`;
}
export function prepareWholeEventImport(base:StudioDocument,text:string,mode:"create"|"update",knownIds:string[],categories:WholeEventCategory[]=allWholeEventCategories){
  if(text.length>15*1024*1024)throw Error("Use an event file smaller than 15 MB.");
  const input=JSON.parse(text);
  if(input?.schema!=="infirals.esr.event.v1"||input.mode!==mode||input.context!==(mode==="update"?fingerprint(base):"new-event"))throw Error("This template is outdated or belongs to another operation. Download a fresh script.");
  const incoming=structuredClone(input.document) as StudioDocument;
  if(!incoming?.event||incoming.event.game!==base.event.game)throw Error("Keep the selected game unchanged.");
  if(mode==="update"&&incoming.event.id!==base.event.id)throw Error("Keep the existing event ID unchanged.");
  const next=selectedEventData(base,incoming,mode,categories);
  if(mode==="create"&&knownIds.includes(next.event.id))throw Error("This event ID already exists. Use Update event instead.");
  if(mode==="update"){
    if(next.event.id!==base.event.id)throw Error("Keep the existing event ID unchanged.");
    if(base.event.archive?.teams.some(t=>!next.event.archive?.teams.some(n=>n.id===t.id&&t.roster.every(p=>n.roster.some(q=>q.id===p.id)))))throw Error("Keep existing team and roster IDs in a full-event update. Remove identities manually after review.");
    if(base.matches.some(m=>!next.matches?.some(n=>n.id===m.id)))throw Error("Keep existing matches in a full-event update. Remove records manually after review.");
    if(base.artwork||next.artwork)next.artwork={...base.artwork,...next.artwork};
    for(const team of next.event.archive?.teams??[]){const old=base.event.archive?.teams.find(t=>t.id===team.id);if(!team.logoSrc&&old){team.logoSrc=old.logoSrc;team.logoBackground=old.logoBackground;}}
    for(const key of ["logoSrc","bannerSrc","cardBannerSrc","logoBackground","bannerBackground","cardBannerBackground"] as const)if(!next.event[key])Object.assign(next.event,{[key]:base.event[key]});
  }
  next.liveUntil=mode==="update"&&!categories.includes("visibility")?base.liveUntil:null;
  const fallback=`/assets/esports/games/${next.event.game==="bgmi"?"bgmi.webp":next.event.game==="pubgm"?"pubg.webp":"free-fire.webp"}`;
  if(mode==="create"||categories.includes("artwork")){
    next.event.logoSrc||=fallback;
    if(!next.event.bannerSrc){next.event.bannerSrc=next.event.logoSrc;next.event.bannerKind="logo";}
  }
  if(mode==="create"||categories.includes("teams"))for(const team of next.event.archive?.teams??[])team.logoSrc||=fallback;
  if(next.event.archive){next.event.archive.matches=[];next.event.archive.players=[];delete next.event.archive.playerTotals;}
  const errors=validateStudioDocument(next,true);if(errors.length)throw Error(errors.join(" "));
  if(next.status==="upcoming"&&(next.event.podium.length||next.event.awards.length))throw Error("Upcoming events cannot include podium or awards.");
  const changes=studioChanges(mode==="update"?base:undefined,next);
  if(JSON.stringify(base.event.news)!==JSON.stringify(next.event.news))changes.push({label:"Event news",before:`${base.event.news?.length??0} entries`,after:`${next.event.news?.length??0} entries · ${(next.event.news??[]).map(n=>n.title).join(", ")}`});
  return {document:next,changes};
}
