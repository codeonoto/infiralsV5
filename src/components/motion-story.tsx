"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useMotionPreference } from "@/lib/motion-preference";
export function MotionStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const enabled = useMotionPreference();
  useEffect(() => {
    if (!enabled) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(min-width: 0px)", () => {
      const lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: { offset: -110 }, prevent: node => !!node.closest('[role="dialog"]') });
      const tick = (time: number) => lenis.raf(time * 1000);
      const scrollTop=()=>lenis.scrollTo(0,{immediate:true}); window.addEventListener("infirals:scroll-top",scrollTop);
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick);
      const context = gsap.context(() => {
        const header=document.querySelector<HTMLElement>(".site-header");
        const dark=root.current?.querySelector(".vision-dark");
        if(header && dark) ScrollTrigger.create({trigger:dark,start:"top 94px",end:"bottom 94px",onToggle:self=>{if(self.isActive)header.dataset.inverted="true";else delete header.dataset.inverted;}});
        const opening = gsap.timeline({defaults:{ease:"power3.out"}});
        opening.from(".title-line > span", { yPercent: 112, stagger: 0.12, duration: 1.1 }).from(".hero-intro", { y: 24, opacity: 0, duration: 0.8 },0.25);
        gsap.utils.toArray<HTMLElement>(".appear").forEach(element => gsap.from(element, { y: 40, opacity: 0, duration: 0.85, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 92%", once: true } }));
        gsap.utils.toArray<HTMLElement>(".story-step").forEach((element,i) => gsap.from(element,{y:50,opacity:0,duration:.8,delay:i*.08,scrollTrigger:{trigger:element,start:"top 90%",once:true}}));
        if(root.current?.querySelector(".gaming-scene-wrap")) gsap.fromTo(".gaming-scene-wrap",{y:0},{y:-45,ease:"none",scrollTrigger:{trigger:".gaming-hero",start:"top top",end:"bottom top",scrub:1}});
        gsap.utils.toArray<HTMLElement>(".world-chapter").forEach(chapter => {
          const image=chapter.querySelector(".chapter-art img");
          const copy=chapter.querySelector(".chapter-copy");
          if(image)gsap.fromTo(image,{yPercent:4,scale:1.04},{yPercent:-4,scale:1,ease:"none",scrollTrigger:{trigger:chapter,start:"top bottom",end:"bottom top",scrub:1.2}});
          if(copy)gsap.from(copy.children,{y:35,opacity:0,stagger:.075,duration:.8,ease:"power3.out",scrollTrigger:{trigger:copy,start:"top 88%",once:true}});
        });
        const words = gsap.utils.toArray<HTMLElement>(".manifesto-word");
        if(words.length) gsap.fromTo(words,{color:"#444444"},{color:"#ffffff",stagger:.15,ease:"none",scrollTrigger:{trigger:".manifesto",start:"top 85%",end:"bottom 45%",scrub:.6}});
        const logo = root.current?.querySelector<SVGPathElement>(".logo-stage .logo-stroke");
        if(logo){const length=logo.getTotalLength(); gsap.set(logo,{strokeDasharray:length,strokeDashoffset:length}); const reveal=gsap.timeline({scrollTrigger:{trigger:".logo-stage",start:"top 80%",end:"center 45%",scrub:.8}});reveal.to(logo,{strokeDashoffset:0,duration:1,ease:"none"}).fromTo(".logo-stage .logo-fill",{opacity:0},{opacity:1,duration:.35});gsap.from(".logo-stage .brand-logo",{rotation:-8,scale:.85,scrollTrigger:{trigger:".logo-stage",start:"top bottom",end:"bottom center",scrub:1}});}
        if(root.current?.querySelector(".connection-art img"))gsap.fromTo(".connection-art img",{scale:1.12},{scale:1,ease:"none",scrollTrigger:{trigger:".connection-art",start:"top bottom",end:"bottom top",scrub:1}});
      },root);
      let active=true; const refresh=()=>{if(active)ScrollTrigger.refresh();}; document.fonts.ready.then(refresh);window.addEventListener("load",refresh,{once:true});
      return ()=>{active=false;context.revert();const header=document.querySelector<HTMLElement>(".site-header");if(header)delete header.dataset.inverted;gsap.ticker.remove(tick);lenis.off("scroll",ScrollTrigger.update);lenis.destroy();window.removeEventListener("load",refresh);window.removeEventListener("infirals:scroll-top",scrollTop);};
    });
    return ()=>media.revert();
  },[pathname,enabled]);
  return <div ref={root}>{children}</div>;
}
