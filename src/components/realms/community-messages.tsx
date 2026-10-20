"use client";
import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ArrowDownLeftIcon } from "@phosphor-icons/react";
import { draftMessages } from "@/content/spirals-archive";

export function CommunityMessages() {
  const [active,setActive] = useState(3);
  return <section className="community-messages" aria-labelledby="messages-title"><p className="realms-small-label">Community message / draft</p><h2 id="messages-title">WORDS FOR<br />OUR WORLDS.</h2><div className="message-stack">{draftMessages.map((message,index) => <button key={`${message.realm}-${index}`} className={`message-card ${active === index ? "is-active" : ""}`} onMouseEnter={() => setActive(index)} onClick={() => setActive(index)} onFocus={() => setActive(index)} aria-pressed={active === index}><span className="message-draft">Community message · draft</span><span className="message-quote">“{message.text}”</span><span className="message-author"><Image src={message.image} alt="" width={64} height={64} /><span><b>{message.realm}</b><small>{message.role}</small></span></span></button>)}</div><p className="archive-note">Editorial draft messages for the design. These are not submitted player testimonials.</p></section>;
}
const links=[{label:"TOP BUILDS",href:"#spirals-builds",description:"Explore nine player builds.\nSee the dragon’s egg throne,\ncastles, homes and a pagoda.\nFind out who built each one\nand browse the archive."},{label:"BUILD LEADERBOARD",href:"#spirals-results",description:"See the Republic Day finalists:\nBharat Mata, Shiv Ji and the Core.\nCompare their scores across\nfive judging categories\nand explore each build."},{label:"MINI PVP",href:"#spirals-pvp",description:"Revisit the three combat arenas:\nheavy attacks with the mace,\nsword combos and critical hits,\nand a dedicated arena for\nBedrock and Pocket Edition."},{label:"OUR JOURNEY",href:"#journey",description:"Start with Winzestiers and follow\nfour seasons of Half Heart.\nRevisit INFIRALS and Spirals,\nand the friendships that grew\nthrough each of these worlds."}];
export function RealmsMarquee() {
  const root=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const element=root.current;
    if(!element)return;
    let inView=false;
    let tween:gsap.core.Tween;
    const context=gsap.context(()=>{
      tween=gsap.to(".realms-marquee-track",{xPercent:-50,duration:28,ease:"none",repeat:-1,paused:true,force3D:true});
    },element);
    const sync=()=>{
      const active=inView&&!document.hidden;
      element.dataset.animationActive=String(active);
      tween.paused(!active);
    };
    const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0,rootMargin:"-78px 0px 0px 0px"});
    observer.observe(element);
    document.addEventListener("visibilitychange",sync);
    sync();
    return ()=>{observer.disconnect();document.removeEventListener("visibilitychange",sync);context.revert();delete element.dataset.animationActive;};
  },[]);
  return <div className="realms-marquee" ref={root}><div className="realms-marquee-track">{[0,1].map(index=><span key={index} aria-hidden={index===1 ? true : undefined} inert={index===1 ? true : undefined}>{links.map(link=><span className="marquee-link-item" key={link.href}><span>{link.description}</span><a href={link.href} tabIndex={index===1 ? -1 : undefined}>{link.label}<ArrowDownLeftIcon size={32} aria-hidden="true" /></a></span>)}</span>)}</div></div>;
}
