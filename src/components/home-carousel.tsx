"use client";
import { KeywordText } from "./keyword-text";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeftIcon, ArrowRightIcon, PauseIcon, PlayIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { useMotionPreference } from "@/lib/motion-preference";
import gsap from "gsap";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const isReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
const getServerMotion = () => true;

function subscribeToMotion(change: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

type Item = {title: string; body: string; href: string; name?: string; image?: string; linkLabel?: string};
export function HomeCarousel({items, variant, label}: {items: Item[]; variant: "showcase" | "realms"; label: string}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [playRequested, setPlayRequested] = useState(false);

  const [visible, setVisible] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLElement>(null);
  const elapsed = useRef(0);
  const previousIndex = useRef(0);
  const pageMotion = useMotionPreference();
  const reducedMotion = useSyncExternalStore(subscribeToMotion, isReducedMotion, getServerMotion);
  const enabled = (pageMotion && !reducedMotion) || playRequested;
  useEffect(() => { const node = viewport.current; if (!node) return; const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: .2}); observer.observe(node); return () => observer.disconnect(); }, []);
  useEffect(() => {
    if (previousIndex.current !== index) {elapsed.current = 0; previousIndex.current = index;}
    if (progress.current) progress.current.style.transform = `scaleX(${elapsed.current / 6500})`;
    if (variant !== "showcase" || !enabled || paused || !visible) return;
    const node = viewport.current;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += Math.min(now - last, 100);
      last = now;
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(elapsed.current / 6500,1)})`;
      if (elapsed.current >= 6500) {elapsed.current = 0; setIndex(current => (current + 1) % items.length); return;}
      frame = requestAnimationFrame(tick);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frame);
      if (node) node.dataset.animationActive = String(!document.hidden);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      if (node) node.dataset.animationActive = "false";
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [variant, enabled, paused, visible, index, items.length]);
  useEffect(() => {
    const node = viewport.current;
    const card = node?.querySelector<HTMLElement>(".home-carousel-card");
    if (!node || !card) return;
    const target = () => Math.min(index * (card.offsetWidth + 24), node.scrollWidth - node.clientWidth);
    // Disable snap only during the tween so it cannot fight intermediate positions.
    node.style.scrollSnapType = "none";
    const restoreSnap = () => { node.style.scrollSnapType = ""; };
    const animation = !reducedMotion && enabled && node.scrollLeft !== target()
      ? gsap.to(node, { scrollLeft: target(), duration: .65, ease: "power3.out", onComplete: restoreSnap })
      : null;
    if (!animation) { node.scrollLeft = target(); restoreSnap(); }
    let width = node.clientWidth;
    const resize = new ResizeObserver(() => {
      if (node.clientWidth === width) return;
      width = node.clientWidth;
      animation?.kill();
      node.scrollLeft = target();
      restoreSnap();
    });
    resize.observe(node);
    return () => { animation?.kill(); resize.disconnect(); restoreSnap(); };
  }, [index, enabled, reducedMotion]);
  const move = (delta: number) => {
    const node = viewport.current;
    const card = node?.querySelector<HTMLElement>(".home-carousel-card");
    const lastIndex = variant === "realms" && node && card ? Math.ceil((node.scrollWidth - node.clientWidth) / (card.offsetWidth + 24)) : items.length - 1;
    const count = Math.min(lastIndex + 1, items.length);
    setIndex(current => (Math.min(current, count - 1) + delta + count) % count);
  };
  return <div className={`home-carousel ${variant}`} role="region" aria-roledescription="carousel" aria-label={label} onFocusCapture={event => {if (event.target instanceof Element && event.target.closest(".home-carousel-viewport")) setPaused(true);}}>
    <div ref={viewport} className="home-carousel-viewport" tabIndex={0} onKeyDown={event => {if (event.key === "ArrowRight") {event.preventDefault(); move(1);} if (event.key === "ArrowLeft") {event.preventDefault(); move(-1);}}} aria-label={`${label}, use left and right arrow keys`}>
      <div className="home-carousel-track">{items.map((item, i) => <div className="home-carousel-card" key={item.title} role="group" aria-roledescription="slide" aria-label={`${i+1} of ${items.length}: ${item.name || item.title}`}><div className="carousel-copy">{item.name && <span className="service-name service-tag"><i data-color={["green","blue","yellow"][i % 3]} aria-hidden="true"/>{item.name}</span>}{variant === "showcase" ? <h3>{item.title.split("\n").map(line => <span key={line}>{line}</span>)}</h3> : <h3>{item.title}</h3>}<p><KeywordText>{item.body}</KeywordText></p><Link href={item.href} className="home-button">{item.linkLabel ?? "More details"} <ArrowUpRightIcon size={16} aria-hidden="true"/></Link></div>{variant === "showcase" ? <div className="service-art"><Image src={`/assets/landing/services/${item.image}.webp`} alt={`INFIRALS teddy with an embroidered logo representing ${item.name}`} fill unoptimized sizes="(max-width:600px) 90vw, 48vw"/></div> : <div className="realm-card-art"><Image className="realm-image-mono" src={`/assets/landing/gaming/${item.image}.webp`} unoptimized alt={`${item.title}: cinematic Minecraft ${item.image?.split("-").at(-1)} biome concept landscape`} fill sizes="(max-width: 600px) 85vw, (max-width: 1050px) 45vw, 33vw"/><Image className="realm-image-color" src={`/assets/landing/gaming/${item.image}.webp`} alt="" aria-hidden="true" fill unoptimized sizes="(max-width:600px) 85vw, 33vw"/><span>Concept artwork</span></div>}</div>)}</div>
    </div>
    <div className="home-carousel-controls">{variant === "showcase" ? <><button onClick={() => {if(!enabled) {setPlayRequested(true);setPaused(false);} else setPaused(value => !value);}} aria-label={paused || !enabled ? "Play service carousel" : "Pause service carousel"}>{paused || !enabled ? <PlayIcon size={17} aria-hidden="true"/> : <PauseIcon size={17} aria-hidden="true"/>}</button><div className="carousel-dots">{items.map((item,i) => <button key={item.title} onClick={() => {setIndex(i);setPaused(true);}} aria-label={`Show service ${i+1}: ${item.name}`} aria-current={index===i ? "true" : undefined}><span><i ref={index===i ? progress : undefined} aria-hidden="true"/></span></button>)}</div></> : <><button aria-label="Previous SMP" onClick={() => move(-1)}><ArrowLeftIcon size={18} aria-hidden="true"/></button><button aria-label="Next SMP" onClick={() => move(1)}><ArrowRightIcon size={18} aria-hidden="true"/></button></>}</div>
  </div>;
}
