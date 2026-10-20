"use client";

import Image from "next/image";
import { PlaylistSquareArrow } from "./playlist-square-arrow";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { FlagIcon, HeartIcon, UsersThreeIcon, CastleTurretIcon, SparkleIcon, ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { PlayerCredit } from "./player-credit";
import { RealmsPoll } from "./realms-poll";
import "./journey-refinements.css";

const chapters = [
  { year: "The beginning", name: "From zero. To all of us.", text: "One world, a few friends and an idea worth building. Winzestiers was our first identity. More worlds followed, friendships grew, and that shared spirit became INFIRALS.", players: [], playlist: "", icon: SparkleIcon },
  { year: "2021", name: "Winzestiers SMP", text: "Sblockgamer and ERAwatBGM started their first SMP community together. This was where they met DarkRadian.", players: ["SBlockGamerYT_", "ERAwatBGM", "DarkRadianYT_"], playlist: "PLvPJuLsuWT6HAETKLwELG8jtGD2hz236p", icon: FlagIcon },
  { year: "2022", name: "Half Heart S1", text: "The first Lifesteal chapter. Twenty players started together, learning PvP and meeting Midknight, AsianBihari and Sunny along the way.", players: ["MidKniight_", "AsianBihari", "Sunnypapa_"], playlist: "PLvPJuLsuWT6GwoZ7szjY6Rvr_bP1qh3HK", icon: HeartIcon },
  { year: "2022", name: "Half Heart S2", text: "Another Lifesteal season brought new friends, shared battles and the arrival of RupeshPlays.", players: ["RupeshPlays"], playlist: "PLvPJuLsuWT6GTPjUxszB9ewFoLqFSW4ib", icon: HeartIcon },
  { year: "2023", name: "Half Heart S3", text: "Team fights, base raids and loot wars shaped this competitive season. Every stolen heart changed the balance between rivals.", players: [], playlist: "PLvPJuLsuWT6GeQQT5CxMrjb0tLkThV_98", icon: HeartIcon },
  { year: "2023", name: "INFIRALS SMP", text: "An open public SMP without a whitelist. Plots, events, concerts, mini-games and content creation gave the community a shared home.", players: [], playlist: "PLvPJuLsuWT6E3gCXIlrQrkAlGUoSNolGZ", icon: UsersThreeIcon },
  { year: "2024", name: "Half Heart S4", text: "The fourth and final Half Heart season brought strategic alliances, raids and high-stakes Lifesteal competition.", players: [], playlist: "PLvPJuLsuWT6GqPRypfvhJSJClfEwb2JJ3", icon: HeartIcon },
  { year: "2025–26", name: "Spirals MC", text: "July 2025 to May 2026. A world of kingdoms, an economy, arenas and build competitions. The server has closed; the stories live on.", players: ["ALPHA", "NotSofaygo", "SBlockGamerYT_"], playlist: "PLH6t1UzUlp5c", icon: CastleTurretIcon },
  { year: "Present", name: "The next chapter", text: "There is no active SMP right now. A new world is coming soon. Help us choose where this community goes next.", players: [], playlist: "", icon: SparkleIcon },
];

const playlistArtwork: Record<string, string> = {
  "Winzestiers SMP": "winzestiers",
  "Half Heart S1": "half-heart-s1",
  "Half Heart S2": "half-heart-s2",
  "Half Heart S3": "half-heart-s3",
  "Half Heart S4": "half-heart-s4",
  "INFIRALS SMP": "infirals-s1",
  "Spirals MC": "spirals-s1",
};

const compactFlowQuery = "(max-height: 600px)";
function subscribeCompactFlow(callback: () => void) {
  const query = window.matchMedia(compactFlowQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function compactFlowSnapshot() { return window.matchMedia(compactFlowQuery).matches; }

export function RealmsJourney() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const activeRef = useRef(0);
  const moveRef = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const compactFlow = useSyncExternalStore(subscribeCompactFlow, compactFlowSnapshot, () => false);

  useLayoutEffect(() => {
    if (compactFlow) {
      moveRef.current = index => {
        const target = Math.max(0, Math.min(chapters.length - 1, index));
        activeRef.current = target;
        setActive(target);
        track.current?.children[target]?.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      return;
    }
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
    let busy = false;
    let gestureUsed = false;
    let gestureTimer: ReturnType<typeof setTimeout> | undefined;
    let snapTimer: ReturnType<typeof setTimeout> | undefined;
    let touchY = 0;
    let touchUsed = false;
    let touchPanel: HTMLElement | null = null;
    let navigationTween: gsap.core.Tween | null = null;
    let navigatingSection = false;
    const count = chapters.length - 1;
    const context = gsap.context(() => {
      const tween = gsap.to(track.current, {
        x: () => -(root.current?.clientWidth ?? 0) * count,
        ease: "none",
        scrollTrigger: {
          trigger: root.current, start: "top 78px", end: () => "+=" + window.innerHeight * count,
          pin: true, pinSpacing: true, scrub: true, invalidateOnRefresh: true,
          onToggle: self => { if (root.current) root.current.dataset.pinned = String(self.isActive); },
          onUpdate: self => {
            const index = Math.round(self.progress * count);
            if (index !== activeRef.current) { activeRef.current = index; setActive(index); }
            if (range.current) range.current.value = String(index);
            if (snapTimer) clearTimeout(snapTimer);
            if (!busy && !navigatingSection && self.isActive) {
              snapTimer = setTimeout(() => {
                if (busy || navigatingSection || !self.isActive) return;
                const target = Math.round(self.progress * count);
                const position = self.start + (self.end - self.start) * target / count;
                if (Math.abs(window.scrollY - position) > 2) moveRef.current(target);
              }, 220);
            }
          },
        },
      });
      trigger.current = tween.scrollTrigger ?? null;
      moveRef.current = index => {
        const current = trigger.current;
        if (!current) return;
        if (snapTimer) clearTimeout(snapTimer);
        navigationTween?.kill();
        busy = true;
        const target = Math.max(0, Math.min(count, index));
        navigationTween = gsap.to(window, {
          scrollTo: { y: current.start + (current.end - current.start) * target / count, autoKill: false },
          duration: 0.65, ease: "power2.inOut", overwrite: "auto",
          onComplete: () => { busy = false; }, onInterrupt: () => { busy = false; },
        });
      };
    }, root);

    const withinJourney = () => {
      const current = trigger.current;
      return !!current && window.scrollY >= current.start - 2 && window.scrollY <= current.end + 2;
    };
    const scrollablePanel = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>(".journey-timeline>li") : null;
    const scrollPanel = (panel: HTMLElement | null, delta: number) => {
      if (!panel) return false;
      const max = panel.scrollHeight - panel.clientHeight;
      if (max < 2 || delta > 0 && panel.scrollTop >= max - 2 || delta < 0 && panel.scrollTop <= 2) return false;
      panel.scrollTop = Math.max(0, Math.min(max, panel.scrollTop + delta));
      return true;
    };
    const finishGesture = () => {
      if (gestureTimer) clearTimeout(gestureTimer);
      gestureTimer = setTimeout(() => { gestureUsed = false; }, 200);
    };
    const wheel = (event: WheelEvent) => {
      if (navigatingSection || !withinJourney() || event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      if (event.target instanceof Element && event.target.closest("[role=dialog]")) return;
      const direction = Math.sign(event.deltaY);
      if (!direction) return;
      const panel = scrollablePanel(event.target);
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? panel?.clientHeight ?? window.innerHeight : 1);
      if (!busy && scrollPanel(panel, delta)) {
        event.preventDefault();
        event.stopPropagation();
        gestureUsed = true;
        if (snapTimer) clearTimeout(snapTimer);
        finishGesture();
        return;
      }
      const current = trigger.current;
      const atBoundary = current && (direction < 0 && window.scrollY <= current.start + 2 || direction > 0 && window.scrollY >= current.end - 2);
      if (atBoundary) {
        navigationTween?.kill();
        if (snapTimer) clearTimeout(snapTimer);
        if (gestureTimer) clearTimeout(gestureTimer);
        busy = false;
        gestureUsed = false;
        // Hand the outward gesture back to native page scrolling.
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (snapTimer) clearTimeout(snapTimer);
      finishGesture();
      if (busy || gestureUsed) return;
      gestureUsed = true;
      moveRef.current(activeRef.current + direction);
    };
    const touchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? 0;
      touchUsed = false;
      touchPanel = event.target instanceof Element ? event.target.closest<HTMLElement>(".journey-timeline>li") : null;
    };
    const touchMove = (event: TouchEvent) => {
      if (navigatingSection || !withinJourney()) return;
      const delta = touchY - (event.touches[0]?.clientY ?? touchY);
      const canScrollPanel = touchPanel && (delta > 0 ? touchPanel.scrollTop + touchPanel.clientHeight < touchPanel.scrollHeight - 2 : touchPanel.scrollTop > 2);
      if (canScrollPanel && !busy) { touchUsed = true; return; }
      const canAdvance = delta > 0 && activeRef.current < count || delta < 0 && activeRef.current > 0;
      if (canAdvance || busy || touchUsed) event.preventDefault();
      if (Math.abs(delta) > 45 && canAdvance && !busy && !touchUsed) { touchUsed = true; moveRef.current(activeRef.current + Math.sign(delta)); }
    };
    const keyDown = (event: KeyboardEvent) => {
      if (navigatingSection || !withinJourney() || !root.current?.contains(event.target as Node) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.matches("input,textarea,select")) return;
      const direction = ["ArrowRight", "ArrowDown", "PageDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key) ? -1 : 0;
      if (!direction && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      if (event.repeat || busy) return;
      if (direction && ["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(event.key) && scrollPanel(scrollablePanel(event.target), direction * (event.key.startsWith("Page") ? 250 : 45))) return;
      moveRef.current(event.key === "Home" ? 0 : event.key === "End" ? count : activeRef.current + direction);
    };
    const sectionNavigation = (event: Event) => {
      navigatingSection = (event as CustomEvent<string>).detail === "start";
      if (!navigatingSection) return;
      navigationTween?.kill();
      if (snapTimer) clearTimeout(snapTimer);
      if (gestureTimer) clearTimeout(gestureTimer);
      busy = false;
      gestureUsed = false;
      touchUsed = false;
    };
    window.addEventListener("realms:section-navigation", sectionNavigation);
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    window.addEventListener("keydown", keyDown);
    const element = root.current;
    element?.addEventListener("touchstart", touchStart, { passive: true });
    element?.addEventListener("touchmove", touchMove, { passive: false });
    let mounted = true;
    document.fonts.ready.then(() => { if (mounted) ScrollTrigger.refresh(); });
    return () => {
      mounted = false;
      if (gestureTimer) clearTimeout(gestureTimer);
      if (snapTimer) clearTimeout(snapTimer);
      navigationTween?.kill();
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("realms:section-navigation", sectionNavigation);
      element?.removeEventListener("touchstart", touchStart);
      element?.removeEventListener("touchmove", touchMove);
      context.revert();
      trigger.current = null;
    };
  }, [compactFlow]);

  return <section className="blueprint-journey journey-full-panels" id="journey" ref={root} data-pinned="false" data-compact-flow={compactFlow} aria-labelledby="journey-title">
    <div id="realms-about" className="journey-heading"><div><p className="realms-small-label">From Winzestiers to INFIRALS</p><h2 id="journey-title">OUR JOURNEY.</h2></div><p>One scroll. One chapter.<br />From the beginning to today.</p></div>
    <div className="journey-window"><ol className="journey-timeline" ref={track}>{chapters.map((chapter, i) => <li key={chapter.name} aria-hidden={compactFlow ? undefined : active !== i} inert={!compactFlow && active !== i} id={chapter.name === "INFIRALS SMP" ? "infirals-smp" : chapter.name === "Winzestiers SMP" ? "winzestiers" : undefined}>
      <div className="journey-panel-story"><span className="journey-number">0{i + 1} / THE CHRONICLE</span><time>{chapter.year}</time><h3>{chapter.name}</h3><p>{chapter.text}</p><div className="journey-players">{chapter.players.map(name => <PlayerCredit name={name} key={name} />)}</div></div>
      {i === 0 ? <div className="journey-logo-evolution"><figure><Image src="/assets/realms/winzestiers-mark.svg" alt="Original red and white Winzestiers mark" width={280} height={280} /><figcaption>WINZESTIERS / 2021</figcaption></figure><svg className="journey-sketch-arrow" viewBox="0 0 240 110" aria-hidden="true"><path d="M12 80 Q105 -5 215 48 M17 86 Q110 3 220 54 M183 18 L223 53 L185 78" fill="none" stroke="currentColor" strokeWidth="3" /></svg><figure><Image src="/assets/realms/infirals-printed-mark.svg" alt="INFIRALS community mark" width={280} height={190} /><figcaption>INFIRALS / PRESENT</figcaption></figure></div> : chapter.playlist ? <a className="journey-playlist" href={i === 1 ? "https://www.youtube.com/watch?v=TyLtSoz0_40&list=" + chapter.playlist : "https://www.youtube.com/playlist?list=" + chapter.playlist} target="_blank" rel="noreferrer">
        <div className="journey-playlist-art"><Image src={"/assets/realms/journey/" + playlistArtwork[chapter.name] + ".webp"} alt={chapter.name + " playlist video"} width={480} height={360} /></div><div><span>WATCH THE PLAYLIST</span><h4><span>{chapter.name}: the story on screen</span><PlaylistSquareArrow className="journey-playlist-arrow" /></h4></div>
      </a> : <RealmsPoll />}
    </li>)}</ol></div>
    <div className="journey-controls"><div className="journey-progress" aria-hidden="true"><span style={{ transform: `scaleX(${active / (chapters.length - 1)})` }} /></div><label className="sr-only" htmlFor="journey-progress">Choose a journey chapter</label><input ref={range} id="journey-progress" type="range" min={0} max={chapters.length - 1} defaultValue={0} onChange={event => moveRef.current(Number(event.target.value))} /><div className="journey-steps">{chapters.map((chapter, i) => <button className="journey-step" data-visited={i <= active} aria-current={i === active ? "step" : undefined} key={chapter.name} onClick={() => moveRef.current(i)} aria-label={"Go to " + chapter.name}><chapter.icon size={23} weight={i <= active ? "fill" : "regular"} aria-hidden="true" /><span className="journey-step-dot" /><span>{i === 0 ? "START" : chapter.year}</span><small>{chapter.name}</small></button>)}</div><div className="journey-direction-controls"><button aria-label="Previous journey chapter" disabled={active === 0} onClick={() => moveRef.current(active - 1)}><ArrowLeftIcon size={22} aria-hidden="true" /></button><span>{active + 1} / {chapters.length}</span><button aria-label="Next journey chapter" disabled={active === chapters.length - 1} onClick={() => moveRef.current(active + 1)}><ArrowRightIcon size={22} /></button></div></div>
  </section>;
}
