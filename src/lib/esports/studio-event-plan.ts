import {youtubeVideoId} from "./youtube";
import { validateCustomEventTags } from "./event-badge";
import type { StudioDocument } from "./studio-model";

export type StudioEventPlan={teams:number|null;finalists:number|null;stages:number|null;matches:number|null};
export type StudioEventInput={trailerUrl?:string;customTags?:import("./event-badge").EventBadge[];name:string;game:"bgmi"|"pubgm";status:StudioDocument["status"];startsOn:string;endsOn:string;venue:string;teams:string;finalists:string;stages:string;matches:string;prize:string;teamPrize:string;awardPrize:string;currency:"INR"|"USD"|"CNY";series:string;tier:string;organizers:string;source:string;logoVariants?:{light:string;dark:string};logo:string;banner:string};
export function eventPlan(d:StudioDocument):StudioEventPlan{
  const a=d.event.archive!,final=a.stages.find(s=>/grand finals|finals/i.test(s.name)),finalists=final?.teamCount??d.matches.filter(m=>m.stageId===d.stageId).at(-1)?.expectedTeams??null;
  return d.eventPlan??{teams:a.teams.length||null,finalists,stages:a.stages.length||null,matches:d.matches.length||null};
}
export function validateStudioEventInput(v:StudioEventInput):string[]{
  const errors:string[]=[],date=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  if(!v.name.trim()||v.name.length>180)errors.push("Enter the event name.");
  if(!["bgmi","pubgm"].includes(v.game))errors.push("Choose BGMI or PUBG Mobile.");
  if(!["upcoming","ongoing","completed"].includes(v.status))errors.push("Choose an event status.");
  if(!["INR","USD","CNY"].includes(v.currency))errors.push("Choose a supported currency.");
  if(!date(v.startsOn)||!date(v.endsOn)||v.endsOn<v.startsOn)errors.push("Enter valid event dates.");
  errors.push(...validateCustomEventTags(v.customTags));
  if(v.trailerUrl&&!youtubeVideoId(v.trailerUrl))errors.push("Enter a valid YouTube trailer link or video ID.");
  if(!v.venue.trim())errors.push("Enter the venue or Online.");
  for(const [key,label,max] of [["teams","participating teams",1024],["finalists","finalists",1024],["stages","stages",100],["matches","matches",5000]] as const)if(!/^\d+$/.test(v[key])||Number(v[key])<1||Number(v[key])>max)errors.push(`Enter the number of ${label}.`);
  if(Number(v.finalists)>Number(v.teams))errors.push("Finalists cannot exceed participating teams.");
  for(const [key,label] of [["prize","total prize pool"],["teamPrize","team prize pool"],["awardPrize","individual award pool"]] as const)if(v[key].trim()===""||!Number.isFinite(Number(v[key]))||Number(v[key])<0)errors.push(`Enter the ${label}, including 0 when applicable.`);
  if(Math.round(Number(v.prize)*100)!==Math.round((Number(v.teamPrize)+Number(v.awardPrize))*100))errors.push("Team prizes and individual awards must add up to the total prize pool.");
  if(!v.series.trim())errors.push("Enter the event series, such as BMSD or PMGO.");
  if(!["S-Tier","A-Tier","B-Tier","C-Tier","Unrated"].includes(v.tier))errors.push("Choose the event tier.");
  if(!v.organizers.trim())errors.push("Enter at least one organizer.");
  if(v.source&&!/^https:\/\//.test(v.source))errors.push("Use an HTTPS source link.");
  return errors;
}
export function applyStudioEventInput(d:StudioDocument,v:StudioEventInput):StudioDocument{
  const copy=structuredClone(d),organizers=v.organizers.split(",").map(s=>s.trim()).filter(Boolean);
  if(v.startsOn!==d.event.startsOn||v.endsOn!==d.event.endsOn)delete copy.event.datesLabel;
  if(v.trailerUrl!==undefined)copy.event.trailerUrl=v.trailerUrl.trim()||undefined;
  copy.status=v.status;delete copy.event.statusBadge;copy.event.customTags=v.customTags;copy.event.name=v.name.trim();copy.event.startsOn=v.startsOn;copy.event.endsOn=v.endsOn;copy.event.checkpoint.venue=v.venue.trim();copy.sourceUrl=v.source.trim();
  copy.eventPlan={teams:Number(v.teams),finalists:Number(v.finalists),stages:Number(v.stages),matches:Number(v.matches)};
  copy.event.prizePoolInr=Number(v.prize);copy.event.teamPrizePoolInr=Number(v.teamPrize);copy.event.awardPrizePoolInr=Number(v.awardPrize);copy.event.prizeCurrency=v.currency;
  copy.event.prizePool=new Intl.NumberFormat(v.currency==="INR"?"en-IN":"en-US",{style:"currency",currency:v.currency,maximumFractionDigits:2}).format(Number(v.prize));
  copy.event.logoVariants=v.logoVariants;copy.event.organizers=organizers;copy.event.archive!.organizers=organizers;copy.event.logoSrc=v.logo||copy.event.logoSrc;copy.event.bannerSrc=v.banner||v.logo||copy.event.bannerSrc;copy.event.bannerKind=v.banner?"photo":"logo";copy.event.bannerAlt=v.name.trim();
  copy.event.listingTags=[{kind:"game",label:v.game==="bgmi"?"BATTLEGROUNDS MOBILE INDIA":"PUBG MOBILE"},{kind:"series",label:v.series.trim()},...(v.tier==="Unrated"?[]:[{kind:"tier" as const,label:v.tier}])];
  return copy;
}
