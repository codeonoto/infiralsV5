"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { CreatorParagraph } from "./creator-paragraph";
import { YoutubeLogoIcon, InstagramLogoIcon, DiscordLogoIcon } from "@/components/brand-icons";
import LanyardBadge, { Ornament } from "@/components/ui/lanyard-badge";
import StatsBento from "@/components/ui/stats-bento";
import { pageCreators, type PageCreator } from "@/content/creators-page";
import styles from "./creator-roster.module.css";
import { CreatorsReveal, CreatorsSocialLink } from "./creators-ui-motion";

const platforms = [{ key: "youtube", label: "YouTube", Icon: YoutubeLogoIcon }, { key: "instagram", label: "Instagram", Icon: InstagramLogoIcon }, { key: "discord", label: "Discord", Icon: DiscordLogoIcon }] as const;
const brands = [["turnip", "Turnip", "turnip-symbol.svg"], ["world-of-tanks", "World of Tanks", "world-of-tanks.png"], ["world-of-warships", "World of Warships", "world-of-warships.png"], ["mcdonalds", "McDonald’s", "mcdonalds-yellow.svg"], ["sparked-host", "Sparked Host", "sparked-host-symbol.svg"]];
function ChannelName({ name }: { name: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !element.parentElement) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;
    let disposed = false;
    const fit = () => {
      if (disposed) return;
      const font = getComputedStyle(element);
      context.font = `${font.fontWeight} 32px ${font.fontFamily}`;
      const measured = context.measureText(name).width;
      element.style.fontSize = `${Math.min(32, Math.max(12, element.clientWidth / Math.max(1, measured) * 32))}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element.parentElement);
    document.fonts.ready.then(fit);
    return () => { disposed = true; observer.disconnect(); };
  }, [name]);
  return <strong ref={ref} className={styles.channelName}>{name}</strong>;
}
function CreatorBadge({ creator, compact = false }: { creator: PageCreator; compact?: boolean }) {
  return <LanyardBadge name={creator.name} flipButton={false} cardWidth={210} height={compact ? "540px" : "650px"} strapText="INFIRALS CONTENT CREATORS" strapLabel="INFIRALS CONTENT CREATORS" strapColor="#171614" inkColor="#bba57d" cardColor="#e9e2ce" className={styles.badge}
    front={<div className={styles.front}><Ornament className={styles.frontOrnament} /><span>INFIRALS / CONTENT CREATORS</span><div className={styles.avatar}>{creator.avatar && <Image src={creator.avatar} alt={`${creator.name} channel avatar`} fill sizes="80px" />}</div><ChannelName name={creator.name} /><p>{creator.realName || "INFIRALS CREATOR NETWORK"}</p><span className={styles.cardFooter}>PLAY. CREATE. BELONG.</span></div>}
    back={<div className={styles.back}><ChannelName name={creator.name} /><p>YOUR NEXT WATCH STARTS HERE.</p><div className={styles.qr}><Image src={`/assets/creators/qr/${creator.id}.png`} width={100} height={100} alt={`QR code for ${creator.name} YouTube channel`} /></div><div className={styles.backPanel}><Ornament /><small>INFIRALS<br />CONTENT CREATORS</small></div></div>} />;
}
function Journey() {
  return <div className={styles.journey}><h4>THE JOURNEY</h4><ol>{[["2021", "Started YouTube"], ["2023", "Started INFIRALS"], ["2026", "Creator program"], ["→", "Still creating"]].map(([year,label]) => <li key={year}><span>{year}</span><p>{label}</p></li>)}</ol></div>;
}
export function CreatorRoster() {
  return <section id="our-creators" className={styles.section} data-nav-tone="dark" aria-labelledby="roster-title">
    <header className={styles.heading}><CreatorsReveal><h2 id="roster-title">OUR CREATORS</h2><p>The games we play. The stories we tell.<br />Meet the people behind the channels.</p></CreatorsReveal></header>
    <div className={styles.roster}>{pageCreators.map((creator,index) => <article key={creator.id} className={`${styles.row} ${index === 0 ? styles.featured : ""}`}>
      <CreatorsReveal className={styles.info}><span className={styles.eyebrow}>{index === 0 ? "SBLOCKGAMER / FEATURED CREATOR" : `CREATOR / 0${index + 1}`}</span><h3>{creator.name}</h3>{creator.realName && <span className={styles.realName}>{creator.realName}</span>}
        {index === 0 && <div className={styles.featuredDetails}><p className={styles.description}><CreatorParagraph>Gaming videos, live streams, and the community that became INFIRALS. SBlock brings Minecraft worlds, competitive games, and everyday moments from the stream to his channel.</CreatorParagraph></p>
        <h4>ON THE CHANNEL</h4><ul className={styles.points}>{["Minecraft SMP, survival, and builds", "Valorant, GTA V, BGMI, and story games", "Live streams with the community"].map(point => <li key={point}>{point}</li>)}</ul></div>}
        <div className={styles.tags} aria-label={`${creator.name} games and topics`}>{creator.tags.map(tag => <span key={tag}><i />{tag}</span>)}</div>
        {index === 0 && <div className={styles.featuredDetails}><Journey /></div>}
        <nav className={styles.socials} aria-label={`${creator.name} social links`}>{platforms.map(({key,label,Icon}) => creator.socials[key] && <CreatorsSocialLink key={key} href={creator.socials[key]!} target="_blank" rel="noopener noreferrer"><Icon size={22} aria-hidden="true" /><span>{label}</span></CreatorsSocialLink>)}</nav>
      </CreatorsReveal>
      <CreatorsReveal className={styles.analytics} delay={0.08}><StatsBento creator={creator} compact={index !== 0} />{index === 0 && <div className={styles.brands}><h4>WORKED WITH</h4><div>{brands.map(([id,name,file]) => <div key={id} className={styles.brand} data-brand={id}><span className={styles.brandArtwork}><Image src={`/assets/creators/brands/${file}`} alt={name} fill sizes="100px" unoptimized /></span></div>)}</div></div>}</CreatorsReveal><div className={styles.id}><CreatorBadge creator={creator} compact={index !== 0} /></div>
      {index === 0 && <div className={styles.divider} aria-hidden="true" />}
    </article>)}</div><div className={`${styles.divider} ${styles.endDivider}`} aria-hidden="true" />
  </section>;
}
