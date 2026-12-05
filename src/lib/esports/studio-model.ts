import { normalizeTeamCountry } from "./team-nationality";
import {youtubeVideoId} from "./youtube";
import { formatEsportsDate,esportsIsoDay } from "./date-time";
import type { CompletedEsportsEvent, EventArchiveMatch, GameId, PubgmOfficialFeed, ScheduledEsportsEvent } from "./types";
import { validateCustomEventTags } from "./event-badge";
import { studioDaySchedule } from "./studio-day-schedule";
import type { StudioEventPlan } from "./studio-event-plan";
import { stageMatchKey,dailyMatchKey,matchResultErrors } from "./studio-match-validation";
import { studioFeedEnabled,studioFeedBadgeEnabled,studioFeedStage } from "./studio-live-feed";
import { validStudioImageSettings } from "./studio-artwork";
import { stageEntrants, stagePlanErrors, stageGraphErrors, matchStageErrors } from "./studio-stage-plan";

export type StudioGame = Extract<GameId,"bgmi"|"pubgm"|"ffmax">;
export type StudioResult = {teamId:string; rank:number|null; eliminations:number|null; bonus:number};
export type StudioPlayerResult={teamId:string;playerId:string;eliminations:number|null;damage:number|null;knocks:number|null;assists:number|null};
export type StudioMatch = {id:string;stageId:string;number:number;day?:number;dayMatchNumber?:number;lobbyId?:string;map:string;date:string;group:string;expectedTeams:number;status:"upcoming"|"live"|"completed"|"reported";reportedWinner?:{teamId:string;eliminations:number;placement:number;bonus:number};results:StudioResult[];playerResults?:StudioPlayerResult[]};
export type StudioTieBreaker="wins"|"eliminations"|"placement"|"last-match-placement";
export type StudioDocument = {artwork?:Record<string,import("./studio-artwork").StudioArtwork>;version:1;playerStatistics?:{sourceUrl:string;checkedAt:string;totals:NonNullable<NonNullable<CompletedEsportsEvent["archive"]>["playerTotals"]>};event:CompletedEsportsEvent;status:"upcoming"|"ongoing"|"completed";stageId:string;matches:StudioMatch[];liveUntil:string|null;liveFeed?:{enabled:boolean;stageId:string;showLiveBadge?:boolean};podiumVerified:boolean;awardsVerified:boolean;scheduleVerified:boolean;sourceUrl:string;note:string;eventPlan?:StudioEventPlan;tieBreakers?:StudioTieBreaker[]};
export type StudioRecord = {id:string;revision:number;draft:StudioDocument;published:StudioDocument|null;publishedAt:string|null;updatedAt:string;history:{revision:number;action:string;at:string;note:string}[]};
export const liveLeaseMs=15*60*1000;
export const studioGameLabels:Record<StudioGame,string>={bgmi:"BGMI",pubgm:"PUBG Mobile",ffmax:"FF MAX"};
const integer=(n:unknown,max=1000)=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=max;
const validDate=(value:unknown)=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;

export function seedStudioDocument(event:CompletedEsportsEvent):StudioDocument {
  const stage=event.archive?.stages.find(s=>s.name===event.checkpoint.stage)??event.archive?.stages.at(-1);
  const document:StudioDocument={version:1,event:structuredClone(event),status:event.status==="Ongoing"?"ongoing":"completed",stageId:stage?.id??"",matches:(event.archive?.matches??[]).map(m=>({id:m.id,stageId:m.stageId,number:m.number,map:m.map,date:esportsIsoDay(m.startsAt),group:m.group,expectedTeams:m.results.length,status:"completed",results:m.results.map(r=>({teamId:r.teamId,rank:r.rank,eliminations:r.finish,bonus:r.bonus??0}))})),liveUntil:null,podiumVerified:!event.status,awardsVerified:!event.status,scheduleVerified:!event.status,sourceUrl:event.checkpoint.sources[0]?.url??"",note:""};
  const playerIdentity=new Map<string,string>();
  for(const player of event.archive?.players??[]){const team=document.event.archive?.teams.find(t=>t.id===player.teamId);if(!team)continue;let member=team.roster.find(p=>p.id===player.id);if(!member){const used=document.event.archive!.teams.some(t=>t.roster.some(p=>p.id===player.id));member={id:used?`${team.id}-historical-${player.id}`:player.id,entityId:player.id,name:player.name,role:player.role||"Player",isIgl:false,isStaff:false};team.roster.push(member);}playerIdentity.set(player.teamId+":"+player.id,member.id);}
  for(const match of document.matches){const players=(event.archive?.players??[]).flatMap(player=>player.matches.filter(m=>m.matchId===match.id).map(m=>({playerId:playerIdentity.get(player.teamId+":"+player.id)??player.id,teamId:player.teamId,eliminations:m.finish,damage:null,knocks:null,assists:null})));if(players.length)match.playerResults=players;}
  // Scorecards have one editable representation; don't serialize duplicate scores.
  if(document.event.archive){document.event.archive.matches=[];document.event.archive.players=[];delete document.event.archive.playerTotals;}
  document.event.checkpoint.teams=[];document.event.checkpoint.matches=[];document.event.checkpoint.pastDays=[];
  return document;
}

/** Drafts may be incomplete. A published completed scorecard must be complete. */
export function validateStudioDocument(input:unknown,publishing=false):string[] {
  const errors:string[]=[];
  if(!input||typeof input!=="object")return ["Event data is missing."];
  const d=input as StudioDocument;
  if(d.version!==1||!d.event||!["bgmi","pubgm","ffmax"].includes(d.event.game)||!Array.isArray(d.matches)||!d.event.archive)return ["Unsupported event data."];
  const a=d.event.archive;
  if(d.event.showTeamFlags!==undefined&&typeof d.event.showTeamFlags!=="boolean")errors.push("Choose whether to show team flags.");
  const links=d.event.articleLinks;
  if(links!==undefined&&(!Array.isArray(links)||links.length>25||new Set(links.map(link=>link?.id)).size!==links.length||links.some(link=>typeof link?.id!=="string"||!link.id.trim()||link.id.length>150||(link.verifiedOn!==null&&!validDate(link.verifiedOn)))))errors.push("Choose distinct articles with valid verification dates.");
  if(d.playerStatistics){const stats=d.playerStatistics;const totals=stats.totals;if(!/^https:\/\//.test(stats.sourceUrl)||!Number.isFinite(Date.parse(stats.checkedAt))||!totals||!a.stages.some(stage=>stage.id===totals.stageId)||typeof totals.complete!=="boolean"||!Array.isArray(totals.rows)||totals.rows.length>200||new Set(totals.rows.map(row=>row.id)).size!==totals.rows.length||totals.rows.some(row=>!a.teams.some(team=>team.id===row.teamId&&team.roster.some(player=>player.id===row.id&&!player.isStaff))||!integer(row.played,1000)||!integer(row.finish,10000)||!integer(row.rank,200)||[row.max,row.zero,row.fivePlus].some(value=>value!=null&&!integer(value,1000))||[row.damage,row.knocks,row.assists].some(value=>value!==null&&!integer(value,10000000))))errors.push("Check imported player totals, identities and source.");}

  if(d.event.trailerUrl&&(typeof d.event.trailerUrl!=="string"||d.event.trailerUrl.length>2048||!youtubeVideoId(d.event.trailerUrl)))errors.push("Enter a valid YouTube trailer link or video ID.");
  if(d.liveFeed!==undefined&&(!d.liveFeed||typeof d.liveFeed!=="object"||Array.isArray(d.liveFeed)||typeof d.liveFeed.enabled!=="boolean"||(d.liveFeed.showLiveBadge!==undefined&&typeof d.liveFeed.showLiveBadge!=="boolean")||!a.stages.some(s=>s.id===d.liveFeed?.stageId)))errors.push("Choose a valid Live Feed stage and visibility.");
  if(!validDate(d.event.startsOn)||!validDate(d.event.endsOn)||d.event.endsOn<d.event.startsOn)errors.push("Enter valid event start and end dates.");
  if(!/^[a-z0-9][a-z0-9-]{2,95}$/.test(d.event.id)||d.event.slug!==d.event.id)errors.push("Use a valid event ID and matching slug.");
  if(typeof d.event.name!=="string"||!d.event.name.trim()||d.event.name.length>180)errors.push("Enter an event name (up to 180 characters).");
  if(!["upcoming","ongoing","completed"].includes(d.status))errors.push("Choose an event status.");
  errors.push(...validateCustomEventTags(d.event.customTags));
  if(d.event.statusBadge&&(typeof d.event.statusBadge.label!=="string"||!d.event.statusBadge.label.trim()||d.event.statusBadge.label.length>40||!/^#[0-9a-fA-F]{6}$/.test(d.event.statusBadge.color)))errors.push("Choose a status badge label (up to 40 characters) and a valid color.");
  if(!Array.isArray(a.teams)||publishing&&d.status!=="upcoming"&&a.teams.length<2||a.teams.length>100||!Array.isArray(a.stages)||!a.stages.length||a.stages.length>30)return [...errors,"Add 2–100 teams and at least one stage."];
  if(a.teams.some(t=>t.countryCode!==undefined&&normalizeTeamCountry(t.countryCode)!==t.countryCode))errors.push("Choose a valid team nationality.");
  const teams=new Set(a.teams.map(t=>t.id)),stages=new Set(a.stages.map(s=>s.id));
  errors.push(...a.stages.flatMap(stage=>stagePlanErrors(d,stage)),...stageGraphErrors(d));
  const playerIds=a.teams.flatMap(t=>t.roster.map(p=>p.id));
  if(new Set(playerIds).size!==playerIds.length)errors.push("Player IDs must be unique across this event.");
  if(new Set(a.teams.map(t=>t.entityId??t.id)).size!==a.teams.length)errors.push("Two registered teams cannot share the same global team identity in one event.");
  if(a.teams.some(t=>t.entityId!==undefined&&(typeof t.entityId!=="string"||!t.entityId.trim()||t.entityId.length>180)||t.roster.some(p=>p.entityId!==undefined&&(typeof p.entityId!=="string"||!p.entityId.trim()||p.entityId.length>180))))errors.push("Use valid global team and player identity links.");
  if(a.stages.some(s=>!s.name?.trim()||!validDate(s.startsOn)||!validDate(s.endsOn)||s.endsOn<s.startsOn||s.matchCount!==null&&(!integer(s.matchCount,1000)||s.matchCount<1)))errors.push("Each stage needs a name, valid dates and a positive scheduled-match count when known.");
  if(a.teams.some(t=>!t.name?.trim()||!t.code?.trim()||!Array.isArray(t.roster)||t.roster.length>30))errors.push("Each registered team needs a name, code and roster list.");
  if(a.teams.some(t=>publishing&&t.roster.some(p=>!p.name?.trim()||!p.role?.trim())||t.roster.filter(p=>p.isIgl).length>1||t.roster.some(p=>p.isIgl&&p.isStaff)))errors.push("Enter roster member names and roles, with at most one confirmed player IGL per team.");
  if(d.event.logoVariants && (typeof d.event.logoVariants!=="object" || Array.isArray(d.event.logoVariants) || !d.event.logoVariants.light || !d.event.logoVariants.dark))errors.push("Upload both light and dark event logos.");
  // Asset fields stay on reviewed site paths. Never publish javascript/data URLs.
  const safeAsset=(value:unknown)=>!value||typeof value==="string"&&value.startsWith("/")&&!value.startsWith("//")&&!/[\\\u0000-\u001f]/.test(value);
  if(d.artwork!==undefined&&(!d.artwork||typeof d.artwork!=="object"||Array.isArray(d.artwork)||Object.keys(d.artwork).length>400||Object.values(d.artwork).some(item=>!item||typeof item.source!=="string"||!safeAsset(item.source)||!item.views||typeof item.views!=="object"||Array.isArray(item.views)||Object.keys(item.views).length>2||Object.values(item.views).some(v=>!validStudioImageSettings(v)))))errors.push("Use valid saved image adjustments and a site image source.");
  if([d.event.bannerSrc,d.event.cardBannerSrc,d.event.logoSrc,d.event.logoVariants?.light,d.event.logoVariants?.dark,...a.teams.map(t=>t.logoSrc),...d.event.podium.map(p=>p.photoSrc),...d.event.awards.map(a=>a.photoSrc)].some(src=>!safeAsset(src)))errors.push("Use a site asset path for event, team and player images.");
  if(teams.size!==a.teams.length||stages.size!==a.stages.length||!stages.has(d.stageId))errors.push("Team and stage IDs must be unique. Select the current stage.");
  if(!Object.values(a.placementPoints).every(n=>integer(n,1000)))errors.push("Placement points must be whole non-negative numbers.");
  const hasBroadcastSource=d.event.checkpoint.broadcasts.some(b=>/^[-\w]{11}$/.test(b.videoId));
  if(typeof d.sourceUrl!=="string"||d.sourceUrl.length>2000||(publishing&&d.status!=="upcoming"&&!hasBroadcastSource||d.sourceUrl)&&!/^https:\/\//.test(d.sourceUrl))errors.push("Add an HTTPS results source in Event details or a YouTube broadcast in Broadcasts.");
  if(typeof d.note!=="string"||d.note.length>500)errors.push("Keep the update note within 500 characters.");
  if(d.eventPlan){
    if(Object.values(d.eventPlan).some(n=>n!==null&&(!integer(n,5000)||n<1)))errors.push("Declared event counts must be positive whole numbers.");
    if(d.eventPlan.teams!==null&&d.eventPlan.finalists!==null&&d.eventPlan.finalists>d.eventPlan.teams)errors.push("Finalists cannot exceed participating teams.");
  }
  if(d.tieBreakers&&(!Array.isArray(d.tieBreakers)||d.tieBreakers.length>4||new Set(d.tieBreakers).size!==d.tieBreakers.length||d.tieBreakers.some(key=>!["wins","eliminations","placement","last-match-placement"].includes(key))))errors.push("Choose distinct supported tie-break rules.");
  function checkLinks(value:unknown,key=""){
    if(typeof value==="string"){
      if(key==="url"&&value&&!/^https:\/\//.test(value))errors.push("All source links must use HTTPS.");
      if(/Src$/.test(key)&&!safeAsset(value))errors.push("Use site asset paths for images.");
      if(key==="videoId"&&value&&!/^[a-zA-Z0-9_-]{11}$/.test(value))errors.push("Use a valid YouTube video ID.");
    }else if(Array.isArray(value))value.forEach(v=>checkLinks(v,key));
    else if(value&&typeof value==="object")Object.entries(value).forEach(([k,v])=>checkLinks(v,k));
  }
  checkLinks(d.event);
  if(d.event.trailers&&(!Array.isArray(d.event.trailers)||d.event.trailers.length>30||d.event.trailers.some(t=>t.kind!=="trailer"||t.provider!=="youtube"||!t.id||!t.title?.trim()||!t.language?.trim()||!t.channelName?.trim()||!/^[-\w]{11}$/.test(t.videoId))))errors.push("Complete each trailer title, language, channel and YouTube link.");
  if(d.event.checkpoint.broadcasts.some(b=>b.date&&!validDate(b.date)||b.stageId&&!stages.has(b.stageId)))errors.push("Each stream must use a valid event stage and date.");
  if(publishing&&d.event.checkpoint.broadcasts.some(b=>!b.title.trim()||!b.language.trim()||!/^[-\w]{11}$/.test(b.videoId)))errors.push("Complete each broadcast title, language and YouTube link.");
  if(!Number.isFinite(d.event.prizePoolInr)||d.event.prizePoolInr<0)errors.push("Enter a valid prize amount.");
  if([d.event.teamPrizePoolInr,d.event.awardPrizePoolInr].some(n=>!Number.isFinite(n)||n<0))errors.push("Enter valid team and individual award prize pools.");
  if(publishing&&d.eventPlan&&Math.round((d.event.teamPrizePoolInr+d.event.awardPrizePoolInr)*100)!==Math.round(d.event.prizePoolInr*100))errors.push("Team prizes and individual awards must add up to the total prize pool.");
  if([...d.event.podium,...d.event.awards].some(award=>!Number.isFinite(award.prizeInr)||award.prizeInr<0))errors.push("Podium and award prizes must be non-negative amounts.");
  if(d.matches.length>1000)return [...errors,"This event exceeds the match limit."];
  if(new Set(d.matches.map(m=>m.id)).size!==d.matches.length)errors.push("Match IDs must be unique.");
  if(new Set(d.matches.map(m=>stageMatchKey(d,m))).size!==d.matches.length)errors.push("Match numbers must be unique within a stage.");
  if(d.event.game!=="ffmax"&&new Set(d.matches.map(m=>dailyMatchKey(d,m))).size!==d.matches.length)errors.push("Daily match numbers must be unique within each stage day.");
  const live=d.matches.filter(m=>m.status==="live");
  if(live.length>1||live.some(m=>m.stageId!==d.stageId)||live.length&&d.status!=="ongoing")errors.push("Only one match in the current stage can be live.");
  if(d.status==="upcoming"&&d.matches.some(m=>m.status!=="upcoming"))errors.push("Upcoming events cannot contain live or completed matches.");
  for(const m of d.matches){
    errors.push(...matchStageErrors(d,m).map(error=>`Match ${m.number}: ${error}`));
    if(m.status==="reported"&&!((a.stages.find(s=>s.id===m.stageId)?.baseline?.throughMatch??0)>=m.number))errors.push("Reported matches need a verified stage totals checkpoint.");
    if(m.reportedWinner&&(!teams.has(m.reportedWinner.teamId)||[m.reportedWinner.eliminations,m.reportedWinner.placement,m.reportedWinner.bonus].some(n=>!integer(n,1000))))errors.push("Check reported winner identity and points.");
    if(m.day!==undefined&&(!integer(m.day,366)||m.day<1)||m.dayMatchNumber!==undefined&&(!integer(m.dayMatchNumber,1000)||m.dayMatchNumber<1))errors.push("Match day and daily match number must be positive whole numbers.");
    if(!stages.has(m.stageId)||!m.id||!integer(m.number,1000)||m.number<1||typeof m.map!=="string"||publishing&&m.status!=="upcoming"&&!m.map.trim()||m.map.length>80||!validDate(m.date)||!Array.isArray(m.results)||!["upcoming","live","completed","reported"].includes(m.status)){errors.push("Each match needs a valid stage, number, map and date.");continue;}
    if(publishing&&["live","completed"].includes(m.status)&&m.results.length<2||m.results.length>16||new Set(m.results.map(r=>r.teamId)).size!==m.results.length||m.results.some(r=>!teams.has(r.teamId)))errors.push(`Match ${m.number}: select 2–16 different registered teams.`);
    const ranks=m.results.map(r=>r.rank).filter(r=>r!==null);
    errors.push(...matchResultErrors(m).map(error=>`Match ${m.number}: ${error}`));
    if(!integer(m.expectedTeams,16)||m.expectedTeams<2||publishing&&["live","completed"].includes(m.status)&&m.results.length!==m.expectedTeams)errors.push(`Match ${m.number}: enter all ${m.expectedTeams} expected teams before publishing.`);
    if(new Set(ranks).size!==ranks.length)errors.push(`Match ${m.number}: placements must be unique.`);
    for(const r of m.results){
      if(r.rank!==null&&(!integer(r.rank,m.expectedTeams)||r.rank<1)||r.eliminations!==null&&!integer(r.eliminations,200)||!integer(r.bonus,1000))errors.push(`Match ${m.number}: enter valid placement, eliminations and bonus points.`);
    }
    if(publishing&&m.status==="completed"&&m.results.some(r=>r.rank===null||r.eliminations===null))errors.push(`Match ${m.number}: complete every team's placement and eliminations before publishing.`);
    if(m.playerResults){
      if(m.playerResults.length>100||new Set(m.playerResults.map(p=>p.playerId)).size!==m.playerResults.length)errors.push(`Match ${m.number}: player entries must be unique.`);
      for(const p of m.playerResults){const team=a.teams.find(t=>t.id===p.teamId);if(!m.results.some(r=>r.teamId===p.teamId)||!team?.roster.some(r=>r.id===p.playerId&&!r.isStaff)||[p.eliminations,p.damage,p.knocks,p.assists].some(v=>v!==null&&!integer(v,100000)))errors.push(`Match ${m.number}: check player identities and statistic values.`);}
      for(const result of m.results){const players=m.playerResults.filter(p=>p.teamId===result.teamId&&p.eliminations!==null);if(result.eliminations!==null&&players.reduce((n,p)=>n+p.eliminations!,0)>result.eliminations)errors.push(`Match ${m.number}: player eliminations exceed the team total.`);}
    }
  }
  if(publishing&&d.status==="completed"){
    const final=a.stages.find(s=>s.id===d.stageId),baseline=final?.baseline?.throughMatch??0,completed=d.matches.filter(m=>m.stageId===d.stageId&&m.status==="completed").toSorted((a,b)=>a.number-b.number),count=baseline+completed.filter(m=>m.number>baseline).length;
    const minimum=final?.smash&&final.days?final.days.filter(day=>day.day<final.smash!.day).reduce((n,day)=>n+day.matches,0)+final.smash.minMatches:final?.matchCount??0;
    if(!d.scheduleVerified||count<minimum)errors.push("Confirm the event has ended and record every scheduled match in the final stage.");
    const last=completed.at(-1),lastNumber=Math.max(last?.number??0,baseline);
    if(final?.days&&Array.from({length:Math.max(0,lastNumber-baseline)},(_,i)=>baseline+i+1).some(number=>!completed.some(m=>m.number===number)))errors.push("Fill every covered final-stage match slot before finalizing.");
    if(final?.smash&&count<(final.matchCount??0)){
      if(final.smash.threshold===null)errors.push("Confirm the Smash threshold before ending early.");
      const winner=last?.number&&last.number>baseline?last.results.find(r=>r.rank===1):undefined;
      if(winner){const before=structuredClone(d);before.matches=before.matches.filter(m=>m.id!==last!.id);const points=studioStandings(before).find(t=>t.id===winner.teamId)?.points??0;if(points<(final.smash.threshold??Infinity)||d.event.podium.find(p=>p.rank===1)?.teamId!==winner.teamId)errors.push("An early Smash champion must already be eligible before winning the deciding match.");}
      else if(!d.note.trim())errors.push("Add the verified source decision for a Smash finish covered by aggregate totals.");
    }
    if(d.matches.some(m=>m.status!=="completed"&&!(m.status==="reported"&&m.number<=(a.stages.find(s=>s.id===m.stageId)?.baseline?.throughMatch??0))&&!(final?.smash&&m.stageId===d.stageId&&m.status==="upcoming"&&m.number>lastNumber))||!count)errors.push("Complete every scheduled match before finalizing.");
    if(!d.podiumVerified||!d.awardsVerified)errors.push("Verify the podium and awards before finalizing.");
    if(d.event.podium.length!==3||new Set(d.event.podium.map(p=>p.teamId)).size!==3||new Set(d.event.podium.map(p=>p.rank)).size!==3||d.event.podium.some(p=>!teams.has(p.teamId)||![1,2,3].includes(p.rank)))errors.push("Select three different teams for the verified podium.");
  }
  if(publishing&&d.event.awards.some(a=>!teams.has(a.teamId)||!a.playerName.trim()||!a.title.trim()))errors.push("Each award needs a title, player and registered team.");
  if(publishing&&d.status==="completed"&&new Set(studioStandings(d).map(t=>t.points)).size!==studioStandings(d).length&&!d.note.trim())errors.push("Record how official tie-breaks were checked in the final update note.");
  return [...new Set(errors)];
}

export function studioStandings(d:StudioDocument,stageId=d.stageId){
  const a=d.event.archive!;
  const stage=a.stages.find(s=>s.id===stageId)!,baseline=stage.baseline;
  const matches=d.matches.filter(m=>m.stageId===stageId&&m.status==="completed"&&(!baseline||m.number>baseline.throughMatch));
  const ids=new Set(stageEntrants(d,stage));
  return a.teams.filter(t=>ids.has(t.id)).map(t=>{
    const rows=matches.flatMap(m=>m.results.filter(r=>r.teamId===t.id&&r.rank!==null&&r.eliminations!==null));
    const base=baseline?.rows.find(r=>r.teamId===t.id);
    const placement=(base?.placement??0)+rows.reduce((n,r)=>n+(a.placementPoints[String(r.rank)]??0),0),eliminations=(base?.eliminations??0)+rows.reduce((n,r)=>n+(r.eliminations??0),0),bonus=(base?.bonus??0)+rows.reduce((n,r)=>n+r.bonus,0);
    return {id:t.id,team:t.name,code:t.code,countryCode:t.countryCode,logoSrc:t.logoSrc,logoBackground:t.logoBackground,roster:t.roster,played:(base?.played??0)+rows.length,wins:(base?.wins??0)+rows.filter(r=>r.rank===1).length,placement,eliminations,bonusPoints:bonus,points:placement+eliminations+bonus,qualifiedThrough:"Direct qualifiers" as const,qualificationPath:t.qualifications,rank:0};
  }).sort((a,b)=>{
    if(a.points!==b.points)return b.points-a.points;
    // The tie-break order is an event setting edited under "Edit scoring rules".
    // Never apply a rule ahead of it, or a configured Priority 1 (for example
    // Match wins) would silently lose to a hard-coded placement comparison.
    for(const key of d.tieBreakers??["wins","eliminations"]){
      if(key==="last-match-placement"){const last=(id:string)=>[...matches].reverse().flatMap(m=>m.results.filter(r=>r.teamId===id&&r.rank!==null))[0]?.rank??1000;const difference=last(a.id)!-last(b.id)!;if(difference)return difference;}
      else {const difference=b[key]-a[key];if(difference)return difference;}
    }
    return a.team.localeCompare(b.team);
  }).map((t,i)=>({...t,rank:i+1}));
}

export function projectStudioEvent(d:StudioDocument,at:string,now=Date.now()):CompletedEsportsEvent {
  d={...d,stageId:studioFeedStage(d)};
  const e=structuredClone(d.event),a=e.archive!,stage=a.stages.find(s=>s.id===d.stageId)!;
  const standings=studioStandings(d),podiumIds=new Set(d.event.podium.map(p=>p.teamId));
  const ordered=d.status==="completed"&&d.podiumVerified&&!stage.smash?.championTeamId?[...d.event.podium.toSorted((a,b)=>a.rank-b.rank).flatMap(p=>standings.filter(t=>t.id===p.teamId)),...standings.filter(t=>!podiumIds.has(t.id))].map((t,i)=>({...t,rank:i+1})):standings;
  a.teams=a.teams.map(team=>({...team,finalRank:d.status==="completed"?ordered.find(t=>t.id===team.id)?.rank:undefined}));
  if(d.status==="completed")a.teamPrizes=[...ordered.map(team=>({id:d.event.id+"-prize-"+team.id,rank:team.rank,teamId:team.id,prizeInr:d.event.podium.find(p=>p.teamId===team.id)?.prizeInr??a.teamPrizes.find(p=>p.teamId===team.id)?.prizeInr??0})),...a.teamPrizes.filter(prize=>!ordered.some(team=>team.id===prize.teamId))];
  const matches=d.matches.filter(m=>m.stageId===stage.id);
  const completed=matches.filter(m=>m.status==="completed");
  const completedCount=stage.baseline?stage.baseline.throughMatch+completed.filter(m=>m.number>stage.baseline!.throughMatch).length:completed.length;
  if(stage.teamIds){
    e.checkpoint.qualificationStages=a.stages.map(s=>({id:s.id,title:s.name,startsOn:s.startsOn,endsOn:s.endsOn,entrants:stageEntrants(d,s).length,description:s.groups.map(g=>`${g.name}: ${g.teamIds.length} teams`).join(" · ")||s.name,advances:(s.advancement??[]).map(r=>({targetId:r.targetStageId,count:r.places,label:r.label}))}));
    const smash=stage.smash;
    e.checkpoint.smashRule={enabled:Boolean(smash),enabledFromDay:smash?.day??1,threshold:smash?.threshold??undefined,championTeamId:smash?.championTeamId,decidedAfterMatch:smash?.decidedAfterMatch,thresholdAfterMatch:stage.days?.filter(day=>day.day<(smash?.day??1)).reduce((n,day)=>n+day.matches,0)??0,thresholdOffset:0,finalMatch:smash?.decidedAfterMatch??stage.matchCount??0};
  }
  a.matches=d.matches.filter(m=>m.status==="completed").map((m,i):EventArchiveMatch=>({id:m.id,stageId:m.stageId,number:m.number,overallNumber:i+1,map:m.map,startsAt:m.date+"T00:00:00Z",timeKnown:false,group:m.group,results:m.results.map(r=>({teamId:r.teamId,rank:r.rank!,finish:r.eliminations!,position:a.placementPoints[String(r.rank)]??0,bonus:r.bonus,total:(a.placementPoints[String(r.rank)]??0)+r.eliminations!+r.bonus}))}));
  // Publish only explicitly entered player values; unreported damage/assists stay absent.
  const playerRows=d.matches.filter(m=>m.status==="completed").flatMap(m=>(m.playerResults??[]).filter(p=>p.eliminations!==null).map(p=>({...p,matchId:m.id,stageId:m.stageId})));
  a.players=a.teams.flatMap(team=>team.roster.filter(p=>!p.isStaff&&playerRows.some(r=>r.playerId===p.id)).map(p=>({id:p.id,name:p.name,teamId:team.id,role:p.role,matches:playerRows.filter(r=>r.playerId===p.id).map(r=>({matchId:r.matchId,finish:r.eliminations!}))})));delete a.playerTotals;
  const currentPlayers=playerRows.filter(p=>p.stageId===stage.id);
  if(currentPlayers.length){
    const rows=a.players.filter(p=>currentPlayers.some(r=>r.playerId===p.id)).map(p=>{const stats=currentPlayers.filter(r=>r.playerId===p.id);return {id:p.id,name:p.name,teamId:p.teamId,rank:0,played:stats.length,finish:stats.reduce((n,r)=>n+r.eliminations!,0),damage:stats.every(r=>r.damage!==null)?stats.reduce((n,r)=>n+r.damage!,0):null,knocks:stats.every(r=>r.knocks!==null)?stats.reduce((n,r)=>n+r.knocks!,0):null,assists:stats.every(r=>r.assists!==null)?stats.reduce((n,r)=>n+r.assists!,0):null};}).sort((a,b)=>b.finish-a.finish||(b.damage??-1)-(a.damage??-1)).map((p,i)=>({...p,rank:i+1}));
    a.playerTotals={stageId:stage.id,complete:false,rows};
  }
  if(!currentPlayers.length&&d.playerStatistics?.totals.stageId===stage.id)a.playerTotals=structuredClone(d.playerStatistics.totals);
  e.status=d.status==="completed"?undefined:"Ongoing";e.lastImportedAt=at;e.plannedCounts=d.eventPlan;
  if(d.status!=="completed"){e.podium=[];e.awards=[];e.honoraryAwards=[];e.teamAwards=[];}
  const schedule=studioDaySchedule(d,now);
  for(const day of schedule.pastDays){const through=Math.max(...day.matches.map(m=>m.number));const baseline=stage.baseline;if(baseline&&baseline.throughMatch>through)continue;const snapshot={...d,matches:d.matches.filter(m=>m.stageId!==stage.id||m.number<=through)};Object.assign(day,{standings:{teams:studioStandings(snapshot),after:through}});}
  e.checkpoint={...e.checkpoint,id:e.id,eventLogoSrc:e.logoSrc,eventLogoVariants:e.logoVariants,event:e.name,fullName:e.name,stage:stage.name,stageStartsOn:stage.startsOn,stageEndsOn:stage.endsOn,stageMatchCount:stage.smash?.decidedAfterMatch??stage.matchCount??matches.length,completedMatches:completedCount,standingsAfter:completedCount,teams:ordered,...schedule,standingsNote:stage.baseline?`Verified stage totals through Match ${stage.baseline.throughMatch}, plus subsequent recorded results.`:"Recorded match results. Tied totals follow the displayed scoring order; verify event-specific tie-breaks before finalizing.",sources:d.sourceUrl?[{label:d.status==="upcoming"?"Event source":"Results source",url:d.sourceUrl}]:[],provider:{name:"INFIRALS Esports Studio",checkedAt:at,stageId:stage.id,note:"Manually published match results."}};
  return e;
}

export function studioFeed(d:StudioDocument,at:string,now=Date.now()):PubgmOfficialFeed {
  const event=projectStudioEvent(d,at,now),stageId=event.checkpoint.provider!.stageId!,m=d.status==="ongoing"?d.matches.find(m=>m.status==="live"&&m.stageId===stageId):undefined;
  return {state:"connected",checkedAt:new Date(now).toISOString(),lastImportedAt:at,message:"Manually published match results.",checkpoint:event.checkpoint,stageFeed:{eventId:event.id,stageId,enabled:studioFeedEnabled(d),showLiveBadge:studioFeedBadgeEnabled(d),eventStatus:d.status},...(m&&d.liveUntil&&Date.parse(d.liveUntil)>now?{liveMatch:{eventId:event.id,stageId,matchId:m.id,status:"live" as const,observedAt:at,expiresAt:d.liveUntil,source:"INFIRALS Esports Studio"}}:{})};
}

export function studioScheduled(d:StudioDocument,at:string):ScheduledEsportsEvent {
  const e=d.event;
  return {id:e.id,game:e.game,name:e.name,trailerUrl:e.trailerUrl,trailers:e.trailers,status:d.status==="upcoming"?"Upcoming":"Ongoing",statusBadge:e.statusBadge,customTags:e.customTags,dates:e.datesLabel??`${formatEsportsDate(e.startsOn)} – ${formatEsportsDate(e.endsOn)}`,venue:e.checkpoint.venue,prizePool:e.prizePool,prizeAmount:e.prizePoolInr,prizeCurrency:e.prizeCurrency,logoSrc:e.logoSrc,logoVariants:e.logoVariants,logoBackground:e.logoBackground,bannerSrc:e.cardBannerSrc??e.bannerSrc,bannerKind:e.bannerKind,bannerBackground:e.cardBannerBackground,teamCount:d.eventPlan?.teams??e.archive!.teams.length,organizers:e.organizers??e.archive!.organizers,sources:d.sourceUrl?[{label:d.status==="upcoming"?"Event source":"Results source",url:d.sourceUrl}]:[],lastImportedAt:at,overview:e.coverageNote};
}
