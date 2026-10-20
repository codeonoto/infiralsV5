"use client";
import { useEffect, useRef, type PointerEvent } from "react";
import { UserIcon, CrownIcon } from "@phosphor-icons/react";
import { YoutubeLogoIcon, InstagramLogoIcon, DiscordLogoIcon } from "@/components/brand-icons";
import Image from "next/image";
import { creators } from "@/content/creators";
import { useMotionPreference } from "@/lib/motion-preference";
import { CreatorCardSurface } from "./creator-card-surface";

const platforms = [
  {key:"youtube", label:"YouTube", Icon:YoutubeLogoIcon},
  {key:"instagram", label:"Instagram", Icon:InstagramLogoIcon},
  {key:"discord", label:"Discord", Icon:DiscordLogoIcon},
] as const;

export function CreatorWall() {
  const nodes = useRef<(HTMLElement | null)[]>([]);
  const frames = useRef<number[]>([]);
  const pointers = useRef<({wrapper: HTMLDivElement; x: number; y: number} | null)[]>([]);
  const enabled = useMotionPreference();
  useEffect(() => {
    const pending = frames.current;
    const cards = nodes.current;
    const points = pointers.current;
    return () => {
      pending.forEach(frame => cancelAnimationFrame(frame));
      pending.length = 0;
      points.length = 0;
      cards.forEach(node => ["--hover-x","--hover-y","--hover-skew"].forEach(key => node?.style.setProperty(key,"0deg")));
    };
  }, [enabled]);
  const tilt = (event: PointerEvent<HTMLDivElement>, index: number) => {
    if (event.pointerType === "touch" || !enabled) return;
    pointers.current[index] = {wrapper:event.currentTarget,x:event.clientX,y:event.clientY};
    if (frames.current[index]) return;
    frames.current[index] = requestAnimationFrame(() => {
      frames.current[index] = 0;
      const point = pointers.current[index];
      const node = nodes.current[index];
      if (!point || !node) return;
      // One geometry read and style update per painted frame, using the latest pointer.
      const rect = point.wrapper.getBoundingClientRect();
      const x = Math.max(-.5,Math.min(.5,(point.x-rect.left)/rect.width-.5));
      const y = Math.max(-.5,Math.min(.5,(point.y-rect.top)/rect.height-.5));
      node.style.setProperty("--hover-x", `${-y*20}deg`);
      node.style.setProperty("--hover-y", `${x*20}deg`);
      node.style.setProperty("--hover-skew", `${-x*2}deg`);
    });
  };
  const reset = (index: number) => {
    cancelAnimationFrame(frames.current[index] || 0);
    frames.current[index] = 0;
    pointers.current[index] = null;
    const node = nodes.current[index];
    if (!node) return;
    ["--hover-x","--hover-y","--hover-skew"].forEach(key => node.style.setProperty(key,"0deg"));
  };
  return <div className="creator-wall">{creators.map((creator,index) => <div className="creator-entry" key={creator.id} onPointerMove={event => tilt(event,index)} onPointerLeave={() => reset(index)} onPointerCancel={() => reset(index)}>
    <CreatorCardSurface ref={node => {nodes.current[index]=node;}} tabIndex={0} aria-label={`${creator.name}, social profiles`} tone={creator.gender === "male" ? "green" : "pink"}>
      <div className={`creator-banner${creator.banner ? " creator-banner-art" : ""}`}>{creator.banner ? <Image src={creator.banner} alt={`${creator.name} channel banner`} fill sizes="(max-width:600px) 90vw, 33vw"/> : <><span>{creator.name}</span><small>GAMING CREATOR</small></>}</div>
      {creator.founder && <span className="creator-founder" title="INFIRALS founder" role="img" aria-label="INFIRALS founder"><CrownIcon weight="fill" size={22} aria-hidden="true"/></span>}
      {creator.socials.youtube ? <a className="creator-profile" href={creator.socials.youtube} target="_blank" rel="noopener noreferrer" aria-label={`${creator.name} YouTube profile`}>{creator.avatar ? <Image src={creator.avatar} alt="" width={64} height={64} unoptimized/> : <UserIcon weight="fill" size={32} aria-hidden="true"/>}</a> : <span className="creator-profile" role="img" aria-label={`${creator.name} profile photo coming soon`}>{creator.avatar ? <Image src={creator.avatar} alt="" width={64} height={64} unoptimized/> : <UserIcon weight="fill" size={32} aria-hidden="true"/>}</span>}
      <div className="creator-identity"><h3>{creator.name}</h3><div className="creator-tags">{creator.tags.map((tag,tagIndex) => <span key={tag}><i aria-hidden="true" style={{background:["#24bb72","#3898ed","#e8bb16","#ec6381","#a876e8"][tagIndex % 5]}}/>{tag}</span>)}</div></div>
      <div className="creator-subscribers" title={`YouTube subscriber snapshot · ${creator.verifiedAt || "TBD"}`}><strong>{creator.subscriberCount || "TBD"}</strong><span>Subscribers</span></div>
      <p className="creator-message">{creator.message || "A message from this creator will be shared here when their profile is announced."}</p>
      <div className="creator-socials" aria-label={`${creator.name} social links`}>{platforms.map(({key,label,Icon},platformIndex) => {
        const href = creator.socials[key];
        if (!href) return null;
        const className = `creator-social-box creator-social-${platformIndex+1}`;
        const content = <span className="creator-social-icon"><Icon size={25} weight="fill" aria-hidden="true"/><span className="sr-only">{label}</span></span>;
        return <a key={key} className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${creator.name} on ${label}`} title={`${creator.name} on ${label}`}>{content}</a>;
      })}<span className="creator-social-base" aria-hidden="true"/></div>
      <span className="creator-social-status">CHANNEL SOCIALS</span>
    </CreatorCardSurface>
  </div>)}</div>;
}
