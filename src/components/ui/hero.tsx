"use client";

import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import { ArrowUpRightIcon, ArrowBendRightDownIcon } from "@phosphor-icons/react";
import { creators } from "@/content/creators";
import { discordUrl } from "@/content/site";
import { useMotionPreference } from "@/lib/motion-preference";
import { m } from "motion/react";
import { useCreatorsMotion, creatorsTransition } from "@/components/creators/creators-ui-motion";
import { LiquidGlassCard } from "./liquid-glass-card";
import styles from "./hero.module.css";

/** The supplied stacked-type / floating-card composition in INFIRALS tokens. */
export function CreatorsHero() {
  const uiMotion = useCreatorsMotion();
  const root = useRef<HTMLElement>(null);
  const motion = useMotionPreference();
  const tiltFrames = useRef(new Map<HTMLAnchorElement, number>());
  const tiltBounds = useRef(new Map<HTMLAnchorElement, DOMRect>());
  useEffect(() => {
    const frames = tiltFrames.current;
    const bounds = tiltBounds.current;
    return () => {
      frames.forEach(frame => cancelAnimationFrame(frame));
      frames.clear();
      bounds.forEach((_, card) => {
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      });
      bounds.clear();
    };
  }, [motion]);
  const tilt = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!motion || event.pointerType !== "mouse") return;
    const card = event.currentTarget;
    const bounds = tiltBounds.current.get(card);
    if (!bounds) return;
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    cancelAnimationFrame(tiltFrames.current.get(card) || 0);
    tiltFrames.current.set(card, requestAnimationFrame(() => {
      card.style.setProperty("--tilt-x", `${-y * 5}deg`);
      card.style.setProperty("--tilt-y", `${x * 5}deg`);
      tiltFrames.current.delete(card);
    }));
  };
  const resetTilt = (event: PointerEvent<HTMLAnchorElement>) => {
    const card = event.currentTarget;
    cancelAnimationFrame(tiltFrames.current.get(card) || 0);
    tiltFrames.current.delete(card);
    tiltBounds.current.delete(card);
    card.style.removeProperty("--tilt-x");
    card.style.removeProperty("--tilt-y");
  };
  useEffect(() => {
    const element = root.current;
    if (!element || !motion) return;
    const floating = Array.from(element.querySelectorAll<HTMLElement>("[data-floating-card]")).map((card, index) => {
      const animation = card.animate([{ transform: "translateY(35px)" }, { transform: "translateY(-35px)" }, { transform: "translateY(35px)" }], { duration: index === 0 ? 6000 : 7000, iterations: Infinity, easing: "ease-in-out" });
      animation.pause(); animation.currentTime = index * 3500;
      return animation;
    });
    let visible = false;
    const sync = () => {
      const active = visible && !document.hidden;
      element.dataset.active = String(active);
      floating.forEach(animation => active ? animation.play() : animation.pause());
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.01 });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      floating.forEach(animation => animation.cancel());
      delete element.dataset.active;
    };
  }, [motion]);

  return <section ref={root} className={styles.hero} data-nav-tone="canvas" data-company-hero aria-labelledby="creators-title">
    <div className={styles.grid} aria-hidden="true" />
    <div className={styles.topline}><span><i />INFIRALS / CREATORS</span><span>YOUR VOICE. OUR WORLD.</span></div>
    <div className={styles.stage}>
      <m.h1 id="creators-title" className={styles.title} initial={false}
        whileInView={uiMotion ? { opacity: [0.85, 1], y: [14, 0] } : { opacity: 1, y: 0 }}
        viewport={{once:true,amount:0.2}} transition={creatorsTransition}><span>#CREATE</span><span>YOUR OWN</span><span>STORY.</span></m.h1>
      <div className={styles.cards}>
        {creators.filter(creator => ["sblockgamer", "dark-radian", "rupesh-plays"].includes(creator.id)).map((creator, index) => <div className={`${styles.cardPosition} ${index === 0 ? styles.left : index === 1 ? styles.right : styles.third}`} key={creator.id} data-floating-card>
          <a className={styles.card} href={creator.socials.youtube!} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${creator.name} on YouTube`} onPointerEnter={event => {
            if (!motion || event.pointerType !== "mouse") return;
            tiltBounds.current.set(event.currentTarget, event.currentTarget.parentElement!.getBoundingClientRect());
            tilt(event);
          }} onPointerMove={tilt} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
            <LiquidGlassCard className={styles.cardContent}>
            <div className={styles.avatar}><Image src={creator.avatar!} alt={`${creator.name} channel avatar`} fill sizes="(max-width: 600px) 72px, 112px" /></div>
            <h2>{creator.name}</h2>
            </LiquidGlassCard>
          </a>
        </div>)}
      </div>
      <ArrowBendRightDownIcon className={styles.doodleLeft} weight="light" aria-hidden="true" />
      <ArrowBendRightDownIcon className={styles.doodleRight} weight="light" aria-hidden="true" />
      <m.a href={discordUrl} target="_blank" rel="noopener noreferrer" className={styles.badge} aria-label="Join the INFIRALS community on Discord"
        initial={false} animate={{rotate:0,scale:1}} whileHover={uiMotion ? {rotate:-12,scale:1.04} : undefined}
        whileFocus={uiMotion ? {rotate:-12,scale:1.04} : undefined} whileTap={uiMotion ? {scale:0.98} : undefined} transition={creatorsTransition}>
        <svg viewBox="0 0 100 100" aria-hidden="true" className={styles.badgeRing}>
          <defs><path id="creators-community-circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
          <text><textPath href="#creators-community-circle">JOIN THE COMMUNITY • JOIN THE COMMUNITY • </textPath></text>
        </svg>
        <ArrowUpRightIcon size={44} weight="bold" aria-hidden="true" />
      </m.a>
    </div>
  </section>;
}
