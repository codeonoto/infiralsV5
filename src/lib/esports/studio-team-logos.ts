import type {StudioDocument} from "./studio-model";
import type {StudioTeamSource} from "./studio-team-import";
import type {StudioArtwork} from "./studio-artwork";
import {setStudioArtwork} from "./studio-artwork";

export function savedTeamLogos(sources:StudioTeamSource[],game:string,eventId:string){
  const seen=new Set<string>();
  return sources.filter(source=>source.game===game&&source.id!==eventId).toSorted((a,b)=>b.endsOn.localeCompare(a.endsOn)).flatMap(source=>source.teams.flatMap(team=>{
    if(!team.logoSrc?.startsWith("/")||team.logoSrc.startsWith("//")||team.logoSrc.startsWith("/assets/esports/games/"))return [];
    const key=team.logoSrc+"|"+(team.logoBackground??"");if(seen.has(key))return [];seen.add(key);
    return [{id:source.id+":"+team.id,name:team.name,event:source.name,src:team.logoSrc,background:team.logoBackground,artwork:(source as StudioTeamSource&{artwork?:Record<string,StudioArtwork>}).artwork?.["team-"+team.id]}];
  }));
}
export function reuseTeamLogo(d:StudioDocument,teamId:string,logo:ReturnType<typeof savedTeamLogos>[number]){
  const team=d.event.archive!.teams.find(t=>t.id===teamId);if(!team)throw Error("Choose a registered team.");
  team.logoSrc=logo.src;team.logoBackground=logo.background;
  setStudioArtwork(d,"team-"+team.id,logo.artwork?structuredClone(logo.artwork):undefined);
}
