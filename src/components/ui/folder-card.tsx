"use client";
import { KeywordText } from "../keyword-text";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";

const folderPath = "M-2,151 a16,16 0 0 1 16,-16 h247 c26.6,0 59.3,59 76,59 h149 a32,32 0 0 1 32,32 v368 a32,32 0 0 1 -32,32 h-456 a32,32 0 0 1 -32,-32 Z";

// Supplied folder silhouette, adapted to the existing CSS motion system.
export function FolderCard({title,subtitle,cover}:{title:string;subtitle:string;cover:string}) {
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    let frame = 0;
    const print = card.querySelector<HTMLElement>(".folder-print");
    const update = () => {
      frame = 0;
      if (!card.matches(":hover,:focus-within")) return;
      const bounds = card.getBoundingClientRect();
      const headerBottom = document.querySelector("[data-public-navbar], .reference-header")?.getBoundingClientRect().bottom ?? 100;
      // Prints start in the pocket, directly behind the title panel.
      const pocket = print?.offsetTop ?? bounds.height * .24;
      const available = Math.max(0, bounds.top + pocket - headerBottom - 20);
      const baseWidth = bounds.width * (window.innerWidth <= 600 ? .32 : .36);
      // Keep 85% exposed even near the header: fit the print rather than hiding
      // most of it inside the pocket by clamping its upward travel.
      const trim = print ? print.offsetHeight - (print.firstElementChild as HTMLElement).offsetHeight : 29;
      const naturalHeight = (baseWidth - 12) * 16 / 9 + trim;
      const height = Math.min(naturalHeight, available / .85);
      const width = Math.max(12, (height - trim) * 9 / 16 + 12);
      card.style.setProperty("--print-width", `${width}px`);
      const lift = `${height * .85}px`;
      if (card.style.getPropertyValue("--fan-lift") !== lift) card.style.setProperty("--fan-lift", lift);
    };
    const schedule = () => {
      if (!frame && card.matches(":hover,:focus-within")) frame = requestAnimationFrame(update);
    };
    card.addEventListener("pointerenter", update);
    card.addEventListener("focusin", update);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointerenter", update);
      card.removeEventListener("focusin", update);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  const feature = title.startsWith("SPIRALS") ? {label:"PVP ARENA",color:"red"} : title.startsWith("INFIRALS") ? {label:"DEDICATED PLOT",color:"yellow"} : title.startsWith("HALF") ? {label:"LIFESTEAL",color:"yellow"} : {label:"COMMUNITY",color:"yellow"};
  const photoPrefix = title.startsWith("SPIRALS") ? "spirals" : title.startsWith("INFIRALS") ? "inf" : title.startsWith("HALF") ? "hh" : "winz";
  return <article className="realm-folder" ref={cardRef}>
    <div className="folder-bezel"><div className="folder-cover"><Image src={`/assets/landing/gaming/${cover}.webp`} alt={`${title} Minecraft world concept`} fill unoptimized sizes="(max-width:600px) 85vw, 25vw"/></div>
      <div className="folder-fan" aria-label={`${title} gallery`}>{[1,2,3].map((number,index) => <div className={`folder-print folder-print-${index}`} key={number}><div><Image src={`/assets/landing/smp/${photoPrefix}${number}.webp`} alt={`${title} Minecraft artwork ${number}`} fill unoptimized sizes="(max-width:600px) 32vw, (max-width:1100px) 18vw, 9vw"/></div><span>{title}</span></div>)}</div>
      <div className="folder-panel"><svg viewBox="0 0 516 494" preserveAspectRatio="none" aria-hidden="true"><path d={folderPath}/></svg><div className="folder-copy"><h3><span>{title.replace(/ SMP$/,"")}</span><span>SMP</span></h3><p><KeywordText>{subtitle}</KeywordText></p></div></div>
      <div className="folder-footer"><div className="folder-tags"><span><i data-color="green" aria-hidden="true"/>SURVIVAL</span><span><i data-color="blue" aria-hidden="true"/>CROSS-PLAY SUPPORTED</span><span><i data-color={feature.color} aria-hidden="true"/>{feature.label}</span></div><Link href="/realms" aria-label={`Explore ${title}`}>Explore <ArrowUpRightIcon size={20} aria-hidden="true"/><svg className="explore-marker" viewBox="0 0 120 15" preserveAspectRatio="none" aria-hidden="true"><path d="M4 9 Q35 2 115 7 M10 12 Q58 6 108 10"/></svg></Link></div>
    </div>
  </article>;
}
