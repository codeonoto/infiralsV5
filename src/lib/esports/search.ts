import {formatEsportsDate} from "./date-time";
import {esportsGames,type FeedEvent,type GameId,type PreviewData} from "./types";
import {eventLogoArtwork,gameLogoArtwork} from "./event-logo";
import {eventPodiumRows} from "./event-podium";
import {eventDetailSection} from "./live-status";
import {esportsHref} from "./section-navigation";
import {competitionEventHref} from "./competition-listing";

export type EsportsSearchTag={kind:"status"|"game"|"series"|"tier";label:string};
export type EsportsSearchEntry={kind:"game"|"event";label:string;detail:string;keywords:string;href:string;logoSrc:string;logoBackground:string;logoTone?:"light"|"dark";logoVariants?:{light:string;dark:string};winnerPhotoSrc?:string;winnerPhotoPosition?:string;winnerName?:string;tags:EsportsSearchTag[]};
const aliases:Record<GameId,string>={bgmi:"battlegrounds mobile india",pubgm:"pubg mobile",ffmax:"ffmax free-fire-max free fire max garena",codm:"call of duty mobile codm",valorant:"valorant",cs2:"counter-strike counter strike 2 csgo",pubg:"pubg battlegrounds pc"};
const gameKeywords=(id:GameId)=>{const game=esportsGames.find(game=>game.id===id)!;return `${game.label} ${game.short} ${aliases[id]}`;};
function eventTags(game:GameId,status?:string,supplied:FeedEvent["listingTags"]=[]):EsportsSearchTag[]{
  return [...(status?[{kind:"status" as const,label:status}]:[]),{kind:"game",label:esportsGames.find(item=>item.id===game)!.short},...supplied.filter(tag=>tag.kind!=="game")];
}

export function esportsSearchEntries(data:PreviewData):EsportsSearchEntry[]{
  if(data.searchEntries)return data.searchEntries;
  const entries:EsportsSearchEntry[]=esportsGames.map(game=>({kind:"game",label:game.label,detail:"Game",keywords:gameKeywords(game.id),href:esportsHref(game.id),...gameLogoArtwork(game.id),tags:[]}));
  const eventIds=new Set<string>();
  const claim=(game:GameId,id:string)=>{const key=`${game}:${id}`;if(eventIds.has(key))return false;eventIds.add(key);return true;};
  for(const event of data.completedEvents??[]){
    if(!claim(event.game,event.id))continue;
    const championId=event.podium.find(place=>place.rank===1)?.teamId;
    const winner=eventPodiumRows(event).find(row=>row.champion)?.team??event.checkpoint.teams.find(team=>championId?team.id===championId:team.rank===1);
    entries.push({kind:"event",label:event.name,detail:`${formatEsportsDate(event.startsOn)} – ${formatEsportsDate(event.endsOn)}`,keywords:`${gameKeywords(event.game)} ${event.slug} ${event.listingTags?.map(tag=>tag.label).join(" ")??""}`,href:esportsHref(event.game,`events/${event.slug}`),...eventLogoArtwork(event),winnerPhotoSrc:winner&&event.bannerKind!=="logo"?event.bannerSrc:undefined,winnerPhotoPosition:event.searchImagePosition??(event.slug==="bmsd-2026"?"70% 30%":"center 30%"),winnerName:winner?.team,tags:eventTags(event.game,"Completed",event.listingTags)});
  }
  // Prefer event detail records to fixture previews when both describe an event.
  for(const event of data.scheduledEvents??[]){
    if(!claim(event.game,event.id))continue;
    entries.push({kind:"event",label:event.name,detail:event.dates,keywords:`${gameKeywords(event.game)} ${event.id}`,href:esportsHref(event.game,eventDetailSection(event)),...eventLogoArtwork(event),tags:eventTags(event.game,event.status,[{kind:"tier",label:event.tier??"S-Tier"}])});
  }
  for(const record of data.competitions??[]){
    const event=record.published;if(!event||!claim(event.game,event.id))continue;
      entries.push({kind:"event",label:event.name,detail:(event.startsOn??"2026 · Dates pending")+(event.endsOn?" to "+event.endsOn:""),keywords:`${gameKeywords(event.game)} ${event.id}`,href:competitionEventHref(record),...gameLogoArtwork(event.game),tags:eventTags(event.game,event.coverage==="calendar"?"Calendar":event.status)});
  }
  if(data.bgmi&&!(data.completedEvents??[]).some(event=>event.game==="bgmi"&&(data.bgmi!.id===event.id||data.bgmi!.id.startsWith(`${event.id}-`)))&&!eventIds.has(`bgmi:${data.bgmi.id}`)){
    claim("bgmi",data.bgmi.id);
    entries.push({kind:"event",label:data.bgmi.event,detail:"BGMI · Live feed",keywords:`${gameKeywords("bgmi")} ${data.bgmi.fullName}`,href:esportsHref("bgmi"),...eventLogoArtwork({game:"bgmi",id:data.bgmi.id,logoSrc:data.bgmi.eventLogoSrc,logoVariants:data.bgmi.eventLogoVariants}),tags:eventTags("bgmi")});
  }
  for(const event of data.events){
    if(!claim(event.game,event.id))continue;
    const winner=event.status==="Completed"?event.winner:undefined;
    entries.push({kind:"event",label:event.name,detail:event.stage,keywords:gameKeywords(event.game),href:esportsHref(event.game,`${event.sides?"matches":"events"}/preview`,{fixture:event.id}),...eventLogoArtwork(event),winnerPhotoSrc:winner?.photoSrc,winnerPhotoPosition:winner?.photoPosition??"center 30%",winnerName:winner?.name,tags:eventTags(event.game,event.status,event.listingTags)});
  }
  return entries;
}

export function searchEsports(data:PreviewData,query:string):EsportsSearchEntry[]{
  const normalize=(text:string)=>text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const terms=normalize(query).split(/\s+/).filter(Boolean);
  if(!terms.length)return [];
  return esportsSearchEntries(data).filter(entry=>{const text=normalize(`${entry.label} ${entry.keywords}`);return terms.every(term=>text.includes(term));}).slice(0,8);
}
