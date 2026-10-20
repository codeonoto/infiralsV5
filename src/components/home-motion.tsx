"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useMotionPreference } from "@/lib/motion-preference";
import { animate } from "motion/react";
export function HomeMotion({children}: {children: ReactNode}) {
  const root = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();
  const [started, setStarted] = useState(false);
  useEffect(() => {
    let frame = 0;
    const query = window.matchMedia("(min-width: 601px)");
    const events = ["scroll", "pointerdown", "keydown"] as const;
    const start = () => {
      if (frame) return;
      events.forEach(event => window.removeEventListener(event, start));
      frame = requestAnimationFrame(() => setStarted(true));
    };
    const resize = () => { if (query.matches) start(); };
    if (query.matches) start();
    else events.forEach(event => window.addEventListener(event, start, {passive:true}));
    query.addEventListener("change", resize);
    return () => {
      cancelAnimationFrame(frame);
      events.forEach(event => window.removeEventListener(event, start));
      query.removeEventListener("change", resize);
    };
  }, []);
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    element.dataset.markerMotion = "on";
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).dataset.marked = "true";
        observer.unobserve(entry.target);
      });
    }, {threshold:.65, rootMargin:"0px 0px -12% 0px"});
    element.querySelectorAll(".marker-keyword").forEach(word => observer.observe(word));
    return () => {observer.disconnect(); delete element.dataset.markerMotion;};
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !started) return;
    gsap.registerPlugin(ScrollTrigger);
    // GSAP owns all movement. Motion only adds a fade when that reveal starts.
    const fades: ReturnType<typeof animate>[] = [];
    const fadeStyles = new Map<HTMLElement, string>();
    const fade = (element: HTMLElement) => {
      fadeStyles.set(element, element.style.opacity);
      fades.push(animate(element, {opacity:[.65,1]}, {duration:.8,ease:[.22,1,.36,1]}));
    };
    const lenis = new Lenis({duration:1.3, smoothWheel:true, anchors:{offset:-110}, prevent: node => !!node.closest('[role="dialog"]')});
    const tick = (time: number) => lenis.raf(time * 1000);
    const top = () => lenis.scrollTo(0, {immediate:true});
    const syncVisibility = () => {
      gsap.ticker.remove(tick);
      if (!document.hidden) gsap.ticker.add(tick);
    };
    lenis.on("scroll", ScrollTrigger.update); syncVisibility(); window.addEventListener("infirals:scroll-top", top);
    document.addEventListener("visibilitychange", syncVisibility);
    const context = gsap.context(() => {
      const layoutTop = (element: HTMLElement) => {
        let top = 0;
        let node: HTMLElement | null = element;
        while (node) {top += node.offsetTop; node = node.offsetParent as HTMLElement | null;}
        return top;
      };
      const hero = root.current?.querySelector<HTMLElement>(".home-hero");
      if (hero) ScrollTrigger.create({trigger:hero,start:() => innerWidth > 600 ? "top top" : `top ${document.querySelector("header")?.getBoundingClientRect().height || 82}px`,end:() => `+=${hero.offsetHeight * .82}`,pin:true,pinSpacing:false,anticipatePin:1,invalidateOnRefresh:true});
      if (window.matchMedia("(min-width: 601px)").matches) gsap.from(".home-title-line > span", {yPercent:110, duration:1.1, stagger:.1, ease:"power3.out"});
      // Scale the complete chapter, including its text, from its top edge.
      gsap.utils.toArray<HTMLElement>(".home-black, .home-white").forEach(element => gsap.fromTo(element,{scale:.7,y:() => Math.min(innerHeight*.08,80),transformOrigin:"50% 0%"},{scale:1,y:0,ease:"none",onUpdate:() => window.dispatchEvent(new Event("infirals:surface")),scrollTrigger:{trigger:element,start:() => element.matches(".home-black") ? layoutTop(element)-innerHeight : "top bottom",end:() => element.matches(".home-black") ? layoutTop(element)-innerHeight*.7 : "top 25%",scrub:element.matches(".home-black") ? true : 1.15,invalidateOnRefresh:true}}));
      gsap.utils.toArray<HTMLElement>(".home-reveal").forEach(element => gsap.from(element,{x:-55,duration:1.1,ease:"power3.out",onStart:() => fade(element),scrollTrigger:{trigger:element,start:() => layoutTop(element)-innerHeight*.94,once:true}}));
      gsap.utils.toArray<HTMLElement>(".scroll-heading").forEach(element => gsap.from(element,{x:-90,duration:1.2,ease:"power3.out",onStart:() => fade(element),scrollTrigger:{trigger:element,start:() => layoutTop(element)-innerHeight*.92,once:true}}));
      // The wrapper owns entrance translation; only the card owns pointer rotation.
      gsap.utils.toArray<HTMLElement>(".creator-entry").forEach(element => gsap.from(element,{y:30,duration:.9,ease:"power3.out",onStart:() => fade(element),scrollTrigger:{trigger:element,start:() => layoutTop(element)-innerHeight*.95,once:true}}));
    },root);
    let active = true;
    const refresh = () => {if (active) ScrollTrigger.refresh();};
    void document.fonts.ready.then(refresh);
    window.addEventListener("resize",refresh);
    return () => {active=false;fades.forEach(animation => animation.stop());fadeStyles.forEach((opacity,element) => {element.style.opacity=opacity;});context.revert();gsap.ticker.remove(tick);document.removeEventListener("visibilitychange",syncVisibility);lenis.off("scroll",ScrollTrigger.update);lenis.destroy();window.removeEventListener("resize",refresh);window.removeEventListener("infirals:scroll-top",top);};
  },[enabled, started]);
  return <div ref={root}>{children}</div>;
}
