import type { CompletedEsportsEvent } from "./types";

// Owner-supplied official Instagram posts. Originals and slide URLs are retained
// in each event's artwork manifest; winner banners are deliberately preserved.
const awards: Record<string,string> = {
  "bmsd-2026-mvp":"shubh-ceremony",
  "bmsd-2026-finals-mvp":"legit-ceremony",
  "bmsd-2026-igl":"areeb-ceremony",
  "bmsd-2026-clutch":"harsh-ceremony",
  "bmsd-2026-grenadier":"grenadier-ceremony",
  "bmps-2026-award-0":"scarryjod-ceremony",
  "bmps-2026-award-1":"slug-ceremony",
  "bmps-2026-award-2":"aadi-ceremony",
  "bmps-2026-award-3":"clutch-ceremony",
  "bgms-2026-award-0":"hunterz-award",
  "bgms-2026-award-1":"knowme-award",
  "bgis-2026-award-0":"detrox-ceremony",
  "bgis-2026-award-1":"hunterz-ceremony",
  "bgis-2026-award-2":"termi-ceremony",
  "bgis-2026-award-3":"legit-ceremony",
  "bgis-2026-award-4":"nakul-ceremony",
};
const podiums: Record<string,Partial<Record<2|3,{key:string;position:string}>>> = {
  "bmsd-2026":{2:{key:"second-ceremony",position:"center 44%"},3:{key:"third-ceremony",position:"center 43%"}},
  "bmps-2026":{2:{key:"second-ceremony",position:"center 42%"},3:{key:"third-ceremony",position:"60% 30%"}},
  "bgms-2026":{2:{key:"second-ceremony",position:"center 24%"},3:{key:"third-ceremony",position:"center 24%"}},
  "bgis-2026":{2:{key:"second-ceremony",position:"center 42%"},3:{key:"third-ceremony",position:"center 42%"}},
};
const posts: Record<string,string[]> = {
  "bmsd-2026":["https://www.instagram.com/p/DepDaH6Ew67/"],
  "bmps-2026":["https://www.instagram.com/p/DZ25AfWk9OX/"],
  "bgms-2026":["https://www.instagram.com/p/Dc9GNTxzsBB/","https://www.instagram.com/p/Dc9Fa3izE9L/","https://www.instagram.com/p/Dc9Beo8zGnP/","https://www.instagram.com/p/Dc9BP5ITLjD/"],
  "bgis-2026":["https://www.instagram.com/p/DWePQRfkzDd/"],
};

export function applyEventCeremonyArtwork(event: CompletedEsportsEvent): CompletedEsportsEvent {
  const image=(key:string)=>`/dev/esports-artwork/${event.id}--${key}?v=official-ceremony-1`;
  return {...event,
    awards:event.awards.map(award=>awards[award.id]?{...award,photoSrc:image(awards[award.id]),photoKind:"ceremony",photoPosition:"center 18%"}:award),
    podium:event.podium.map(place=>{
      const asset=place.rank===1?undefined:podiums[event.id]?.[place.rank];
      if(!asset)return place;
      return {...place,photoSrc:image(asset.key),photoKind:"photo",photoPosition:asset.position,playerPhotos:undefined,photoAlt:`${event.checkpoint.teams.find(team=>team.id===place.teamId)?.team} · ${event.name} ${place.rank===2?"runner-up":"third-place"} presentation`};
    }),
    ...(event.archive?{archive:{...event.archive,sources:[...event.archive.sources,...(posts[event.id]??[]).map(url=>({label:"Official award & podium photographs · Instagram",url}))]}}:{}),
  };
}
