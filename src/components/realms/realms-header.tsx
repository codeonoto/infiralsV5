"use client";
import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { navigateWithTransition } from "@/components/route-transition";
import { gsap } from "gsap";
import * as Dialog from "@radix-ui/react-dialog";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { discordUrl } from "@/content/site";
import { RealmsPublicationMorph } from "./realms-publication-morph";
import { realmsFontClasses } from "@/app/realms/fonts";
import "@/app/realms/realms.css";
const socials = [{name:"Discord",url:discordUrl},{name:"YouTube",url:"https://www.youtube.com/@infirals"},{name:"Instagram",url:"https://www.instagram.com/infirals/"},{name:"LinkedIn",url:"https://www.linkedin.com/company/infirals/"}];
export function RealmsHeader() {
 const [open,setOpen]=useState(false);

 const menu=useRef<HTMLDivElement|null>(null);
 const animation=useRef<gsap.core.Timeline|null>(null);
 const closing=useRef(false);
 const mountMenu=useCallback((node:HTMLDivElement|null)=>{
  menu.current=node;
  animation.current?.kill();
  if(!node)return;
  closing.current=false;
  animation.current=gsap.timeline().fromTo(node,{yPercent:-105,scaleX:1,scaleY:1,rotationX:0},{yPercent:0,scaleX:1,scaleY:1,rotationX:0,duration:.7,ease:"power3.inOut"}).fromTo(node.querySelectorAll("nav a,.realms-menu-socials a"),{y:45,opacity:0},{y:0,opacity:1,stagger:.055,duration:.5,ease:"power2.out"},.38);
 },[]);
 useEffect(()=>()=>{animation.current?.kill();},[]);
 function close(after?:()=>void){
  if(closing.current)return;
  closing.current=true;animation.current?.kill();
  animation.current=gsap.timeline({onComplete:()=>{setOpen(false);closing.current=false;after?.();}}).to(menu.current?.querySelectorAll("nav a,.realms-menu-socials a")??[],{opacity:0,y:-20,duration:.2,stagger:.015}).to(menu.current,{scaleX:1,scaleY:1,rotationX:0,yPercent:-105,duration:.6,ease:"power3.inOut"},.1);
 }
 function navigate(event:React.MouseEvent<HTMLAnchorElement>,href:string){if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();close(()=>navigateWithTransition(href));}
 return <header className={`realms-header ${realmsFontClasses}`}><Link href="/" className="realms-home-link" aria-label="Back to INFIRALS home" prefetch={false}><Image className="brand-logo" src="/brand/infirals-mark.svg" width={56} height={40} alt="" unoptimized /><span>Back to <b>INFIRALS</b></span></Link><Link href="/realms" className="realms-publication" aria-label="The Realms Chronicle" aria-current="page" prefetch={false}><RealmsPublicationMorph suspended={open} /></Link><Dialog.Root open={open} onOpenChange={value=>value ? setOpen(true):close()}><Dialog.Trigger asChild><button className="realms-menu-trigger" aria-label="Open navigation"><ListIcon size={27} aria-hidden="true" /></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="realms-menu-overlay" /><Dialog.Content ref={mountMenu} className={`realms-menu ${realmsFontClasses}`}><div className="realms-menu-top"><Dialog.Title>The Realms Chronicle</Dialog.Title><Dialog.Close className="realms-menu-trigger" aria-label="Close navigation"><XIcon size={26} aria-hidden="true" /></Dialog.Close></div><Dialog.Description className="sr-only">Home, Realms and About. Explore the INFIRALS community.</Dialog.Description><nav aria-label="Main navigation"><Link data-managed-transition href="/" onClick={event=>navigate(event,"/")}>HOME</Link><Link data-managed-transition href="/realms" aria-current="page" onClick={event=>navigate(event,"/realms")}>REALMS</Link><Link data-managed-transition href="/realms#journey" onClick={event=>navigate(event,"/realms#journey")}>ABOUT</Link></nav><div className="realms-menu-socials">{socials.map(social=><a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" onClick={()=>close()}>{social.name}</a>)}</div></Dialog.Content></Dialog.Portal></Dialog.Root></header>;
}
