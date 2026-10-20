"use client";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function RealmsMotion({ children }: { children: React.ReactNode }) {
 const root=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);
  let sectionTween: gsap.core.Tween | null = null;
  const finishNavigation = () => window.dispatchEvent(new CustomEvent("realms:section-navigation", { detail: "end" }));
  const navigateSection = (event: MouseEvent) => {
   if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
   const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
   if (!link || !root.current?.contains(link)) return;
   const hash = link.getAttribute("href");
   if (!hash || hash.length < 2) return;
   const destination = document.getElementById(hash.slice(1));
   if (!destination) return;
   event.preventDefault();
   sectionTween?.kill();
   window.dispatchEvent(new CustomEvent("realms:section-navigation", { detail: "start" }));
   ScrollTrigger.refresh();
   const pinned = destination.closest(".pin-spacer");
   const y = Math.max(0, (pinned ?? destination).getBoundingClientRect().top + window.scrollY - 78 + (hash === "#journey" ? 1 : 0));
   window.history.replaceState(null, "", hash);
   sectionTween = gsap.to(window, { scrollTo: { y, autoKill: true, onAutoKill: finishNavigation }, duration: .8, ease: "power2.inOut", onComplete: finishNavigation, onInterrupt: finishNavigation });
  };
  root.current?.addEventListener("click", navigateSection);
  const hoverCleanups: (() => void)[] = [];
  root.current?.querySelectorAll<HTMLElement>(".build-bento,.blueprint-arenas,.spirals-videos,.kingdom-photo-stack").forEach(group => {
   const cards = group.classList.contains("spirals-videos") ? Array.from(group.querySelectorAll<HTMLElement>("[data-stream-card]")) : Array.from(group.children).filter((node): node is HTMLElement => node instanceof HTMLElement);
   let active: HTMLElement | null = null;
   const clear = () => { active = null; cards.forEach(card => { delete card.dataset.archiveHover; delete card.dataset.rowPeer; }); };
   const over = (event: PointerEvent) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const card = cards.find(item => event.target instanceof Node && item.contains(event.target));
    if (!card) { clear(); return; }
    if (card === active) return;
    active = card;
    cards.forEach(item => {
     item.dataset.archiveHover = String(item === card);
     item.dataset.rowPeer = String(item !== card && (group.classList.contains("build-bento") || group.classList.contains("spirals-videos") || Math.abs(item.offsetTop - card.offsetTop) < 3));
    });
   };
   group.addEventListener("pointerover", over);
   group.addEventListener("pointerleave", clear);
   hoverCleanups.push(() => { group.removeEventListener("pointerover", over); group.removeEventListener("pointerleave", clear); clear(); });
  });
  const context=gsap.context(()=>{},root);
  root.current?.querySelectorAll<HTMLElement>("h1.realms-mark,h2.realms-mark,h3.realms-mark,h2 .realms-mark").forEach(element=>element.classList.remove("realms-mark"));
  const marks=root.current?.querySelectorAll<HTMLElement>("p [data-realms-mark],dd [data-realms-mark]")??[];
  marks.forEach(element=>{
   element.classList.add("realms-mark");
  });
  const markerObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    context.add(()=>{gsap.to(entry.target,{"--realms-mark-progress":1,duration:.95,ease:"power2.inOut",delay:.15});});
    markerObserver.unobserve(entry.target);
   });
  },{threshold:.35});
  marks.forEach(element=>markerObserver.observe(element));
  const observer=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{if(!entry.isIntersecting)return;context.add(()=>{
    gsap.fromTo(entry.target,{y:45,opacity:.3},{y:0,opacity:1,duration:.85,ease:"power3.out",clearProps:"transform,opacity"});
    const images=entry.target.querySelectorAll(".kingdom-photo-stack figure,.bento-build,.result-grid>article");
    if(images.length)gsap.fromTo(images,{y:32,opacity:.5},{y:0,opacity:1,duration:.8,stagger:.08,ease:"power2.out",clearProps:"transform,opacity"});
   });observer.unobserve(entry.target);});
  },{threshold:.06});
  root.current?.querySelectorAll("[data-realms-reveal]").forEach(element=>observer.observe(element));
  const element = root.current;
  return ()=>{hoverCleanups.forEach(cleanup=>cleanup());element?.removeEventListener("click",navigateSection);sectionTween?.kill();finishNavigation();observer.disconnect();markerObserver.disconnect();context.revert();marks.forEach(element=>element.classList.remove("realms-mark"));};
 },[]);
 return <div ref={root} data-realms-motion="on">{children}</div>;
}
