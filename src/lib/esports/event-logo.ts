import {esportsGames,type GameId} from "./types";

type LogoEvent={game:GameId;id?:string;slug?:string;logoSrc?:string;logoVariants?:{light:string;dark:string};logoBackground?:string};
export type EventLogoArtwork={logoSrc:string;logoVariants?:{light:string;dark:string};logoBackground:string;logoTone?:"light"|"dark"};
const legacyLogos:Record<string,{logoBackground:string;logoTone?:"light"|"dark"}>={
  "bmsd-2026":{logoBackground:"#25272b",logoTone:"light"},
  "bmps-2026":{logoBackground:"#f5f0e6"},
  "bgis-2026":{logoBackground:"#f5f0e6"},
  "bgms-2026":{logoBackground:"#f5f0e6",logoTone:"dark"},
};

export function gameLogoArtwork(game:GameId):EventLogoArtwork{
  const white=["bgmi","pubgm","pubg","ffmax","codm"].includes(game);
  return {logoSrc:`/assets/esports/games/${esportsGames.find(item=>item.id===game)!.logo}`,logoBackground:white?"#17191c":"#f5f0e6",logoTone:white?"light":undefined};
}

/** Public event artwork wins over legacy tournament art and the game fallback. */
export function eventLogoArtwork(event:LogoEvent):EventLogoArtwork{
  if(event.logoVariants?.light&&event.logoVariants.dark)return {logoSrc:event.logoVariants.light,logoVariants:event.logoVariants,logoBackground:event.logoBackground??"transparent"};
  if(event.logoSrc)return {logoSrc:event.logoSrc,logoBackground:event.logoBackground??"transparent"};
  const slug=event.slug??Object.keys(legacyLogos).find(slug=>event.id===slug||event.id?.startsWith(slug+"-"));
  if(slug&&legacyLogos[slug])return {logoSrc:`/dev/esports-artwork/${slug}--tournament-logo`,...legacyLogos[slug],logoBackground:event.logoBackground??legacyLogos[slug].logoBackground};
  return {...gameLogoArtwork(event.game),...(event.logoBackground?{logoBackground:event.logoBackground}:{})};
}
