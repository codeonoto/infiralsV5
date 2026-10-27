import Image from "next/image";

export function TrophyImage({ size = 24 }: { size?: number }) {
  return <span data-esports-trophy aria-hidden="true" style={{display:"inline-flex",width:size,height:size,flexShrink:0}}><Image src="/assets/esports/ui/trophy.webp" alt="" width={size} height={size} unoptimized style={{width:"100%",height:"100%",objectFit:"contain"}} /></span>;
}
