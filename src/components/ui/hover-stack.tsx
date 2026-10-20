"use client";
import { KeywordText } from "../keyword-text";

// Adapted from the supplied Hyperiux Vault Hover Stack component.
import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { useMotionPreference } from "@/lib/motion-preference";

export interface HoverStackCard {
  id?: number;
  quote: string;
  tag: string;
  bg: string;
  href: string;
}
export interface HoverStackProps {
  cards: HoverStackCard[];
  cardWidth?: number;
  cardHeight?: number;
  overlap?: number;
  hoverLift?: number;
  pushDistance?: number;
  spread?: number;
  rotation?: number;
  duration?: number;
  className?: string;
}
type CSSVars = CSSProperties & Record<string, string | number | undefined>;
const rotations = [-8, 5, -3, 6];

export default function HoverStack({cards, cardWidth=310, cardHeight=390, overlap=190, hoverLift=30, pushDistance=90, spread=24, rotation=7, duration=.55, className=""}: HoverStackProps) {
  const [active, setActive] = useState<number | null>(null);
  const motion = useMotionPreference();
  const prepared = useMemo(() => cards.map((card,index) => ({...card, x:index*overlap, rotation:rotations[index%rotations.length]*rotation/7})),[cards,overlap,rotation]);
  const width = Math.max(0,cards.length-1)*overlap+cardWidth;
  return <div className={`hover-stack ${className}`}>
    <div className="hover-stack-stage" data-active={active !== null || undefined} style={{"--stack-width":`${width}px`,"--stack-height":`${cardHeight+hoverLift+40}px`} as CSSVars} onMouseLeave={event => {const focused = event.currentTarget.querySelector<HTMLElement>(".hover-stack-card:focus-within"); setActive(focused ? Number(focused.dataset.index) : null);}} onBlur={event => {if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);}}>
      {prepared.map((card,index) => {
        const selected = active===index;
        const direction = active===null ? 0 : index<active ? -1 : index>active ? 1 : 0;
        const x = card.x+(motion ? direction*pushDistance : 0);
        const y = motion ? selected ? -hoverLift : direction*spread*.4 : 0;
        const angle = motion ? selected ? 0 : card.rotation : 0;
        const style:CSSVars = {"--card-width":`${cardWidth}px`,"--card-height":`${cardHeight}px`,background:card.bg,transform:`translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${motion&&selected ? 1.035 : 1})`,zIndex:selected ? 20 : index+1,transition:motion ? `transform ${duration}s cubic-bezier(.22,1,.36,1), filter .3s ease` : "none"};
        return <article className="hover-stack-card" data-index={index} data-selected={selected || undefined} key={card.id??card.tag} style={style} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)}>
          <h3>{card.tag}</h3><p><KeywordText>{card.quote}</KeywordText></p>
          <div className="hover-stack-footer"><Link href={card.href} aria-label={`Explore ${card.tag.toLowerCase()}`}><span><ArrowUpRightIcon size={17} aria-hidden="true"/></span>Explore</Link><small>{String(index+1).padStart(2,"0")}</small></div>
        </article>;
      })}
    </div>
  </div>;
}
