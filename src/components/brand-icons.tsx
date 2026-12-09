import type { SVGProps } from "react";
import Image from "next/image";
import publisherLogos from "@/content/profile-collection-logos.json";
import { faClaude, faOpenai, faGoogle, faDiscord, faYoutube, faInstagram, faLinkedinIn, faGithub, faXTwitter, faSpotify, faSoundcloud, faSteam, faXbox, faPlaystation, faTwitch, type IconDefinition } from "@fortawesome/free-brands-svg-icons";

type BrandIconProps = SVGProps<SVGSVGElement> & { size?: number; weight?: string };

// Use the library's brand artwork; UI icon weights do not alter logo shapes.
function brandIcon(definition: IconDefinition) {
  const [width, height, , , path] = definition.icon;
  return function BrandIcon({ size = 24, weight: _weight, ...props }: BrandIconProps) {
    void _weight;
    return <svg data-brand={definition.iconName} width={size} height={size} viewBox={`0 0 ${width} ${height}`} fill="currentColor" color={definition.iconName === "twitch" ? "#9146ff" : undefined} aria-hidden="true" focusable="false" {...props}>{definition.iconName === "instagram" && <defs><linearGradient id="infirals-instagram-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#feda75" /><stop offset=".35" stopColor="#fa7e1e" /><stop offset=".65" stopColor="#d62976" /><stop offset="1" stopColor="#4f5bd5" /></linearGradient></defs>}{(Array.isArray(path) ? path : [path]).map((d, index) => <path key={index} d={d} />)}</svg>;
  };
}

export const OpenAiLogoIcon = brandIcon(faOpenai);
export const ClaudeLogoIcon = brandIcon(faClaude);

// Grok and Perplexity use their standalone marks until the brand library includes them.
function AssistantBrandMark({ name, size = 24 }: { name: "grok" | "perplexity"; size?: number }) {
  return (
    <span
      data-brand={name}
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: size,
        height: size,
        backgroundColor: "currentColor",
        mask: "url(/assets/brand/ai-" + name + ".svg) center / contain no-repeat",
      }}
    />
  );
}

export function GrokLogoIcon({ size }: { size?: number }) {
  return <AssistantBrandMark name="grok" size={size} />;
}

export function PerplexityLogoIcon({ size }: { size?: number }) {
  return <AssistantBrandMark name="perplexity" size={size} />;
}

export const GoogleLogoIcon = brandIcon(faGoogle);
export function GoogleColorLogoIcon({ size = 24 }: { size?: number }) {
  return <Image src="/assets/brand/google-g.png" width={size} height={size} alt="" aria-hidden="true" />;
}
export const DiscordLogoIcon = brandIcon(faDiscord);
export const YoutubeLogoIcon = brandIcon(faYoutube);
export const InstagramLogoIcon = brandIcon(faInstagram);
export const LinkedinLogoIcon = brandIcon(faLinkedinIn);
export const GithubLogoIcon = brandIcon(faGithub);
export const XLogoIcon = brandIcon(faXTwitter);
export const SpotifyLogoIcon = brandIcon(faSpotify);
// Font Awesome does not include JioSaavn; use its official brand favicon.
export function JioSaavnLogoIcon({ size = 24 }: { size?: number }) {
  return <Image src="/assets/brand/jiosaavn.ico" width={size} height={size} alt="" aria-hidden="true" unoptimized />;
}
export const SoundcloudLogoIcon = brandIcon(faSoundcloud);
export const TwitchLogoIcon = brandIcon(faTwitch);
export function KickLogoIcon({ size = 24 }: { size?: number }) {
  return <Image src="/assets/creators/platforms/kick-mark.svg" width={size} height={size} alt="" aria-hidden="true" />;
}
export const SteamLogoIcon = brandIcon(faSteam);
// These publishers have no Font Awesome brand definition; retain their actual artwork.
export function GamePublisherLogoIcon({publisher,size=32,className}:{publisher:string;size?:number;className?:string}){
  if(publisher==='sony')return <span className={className} style={{color:'#006fcd'}}><PlaystationLogoIcon size={size}/></span>;
  if(publisher==='xbox-studios')return <span className={className} style={{color:'#107c10'}}><XboxLogoIcon size={size}/></span>;
  const src=(publisherLogos as Record<string,string>)[publisher];
  return src?<Image src={src} alt="" aria-hidden="true" data-brand-publisher={publisher} className={className} width={size} height={size} unoptimized/>:<span className={className} aria-hidden="true" style={{display:'grid',placeItems:'center',fontWeight:700,fontSize:12}}>{publisher.split('-').map(word=>word[0]).join('').toUpperCase()}</span>;
}
export const XboxLogoIcon = brandIcon(faXbox);
export const PlaystationLogoIcon = brandIcon(faPlaystation);
export function PlaystationDarkPngLogoIcon({ size = 18 }: { size?: number }) {
  return <Image src="/assets/brand/playstation-dark.png" width={size} height={size} alt="" aria-hidden="true" unoptimized />;
}
export function XboxDarkPngLogoIcon({ size = 18 }: { size?: number }) {
  return <Image src="/assets/brand/xbox-dark.png" width={size} height={size} alt="" aria-hidden="true" unoptimized />;
}
export function PlaystationColorPngLogoIcon({ size = 18 }: { size?: number }) {
  return <Image src="/assets/brand/playstation-blue.png" width={size} height={size} alt="" aria-hidden="true" unoptimized />;
}
export function XboxColorPngLogoIcon({ size = 18 }: { size?: number }) {
  return <Image src="/assets/brand/xbox-green.png" width={size} height={size} alt="" aria-hidden="true" unoptimized />;
}
// Font Awesome has no Riot/Epic marks; keep their supplied brand assets here too.
export function RiotGamesLogoIcon({ size = 24 }: { size?: number }) {
  return <Image src="/assets/profile-design/platforms/riot-games.svg" width={size} height={size} alt="" aria-hidden="true" />;
}
export function EpicGamesLogoIcon({ size = 24 }: { size?: number }) {
  return <Image src="/assets/profile-design/platforms/epic-games.svg" width={size} height={size} alt="" aria-hidden="true" />;
}
