"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MorphingText } from "@/components/ui/morphing-text";
import { useMotionPreference } from "@/lib/motion-preference";
import styles from "@/app/esports/esports.module.css";

const quotes = [
  "THE THRONE IS EMPTY.\nMAKE IT YOURS.",
  "THE START\nIS NEVER EASY.",
  "NO SHORTCUTS.\nJUST THE WORK.",
  "PRESSURE ON.\nBACK YOURSELF.",
  "EARN YOUR WIN.\nOWN THE MOMENT.",
];
const emphasis = ["EMPTY", "NEVER EASY", "SHORTCUTS", "PRESSURE", "WIN"];
// Finish the film, lift the PNG, reveal copy, then hold while the chapter covers it.
const endingBeats = { video: .50, png: .515, pngReady: .545, text: .575, lock: .60 };
const beats = [0, .092, .211, .323, endingBeats.text, 1.001];
const shots = [
  { at: 0, time: 0, subject: .73, height: .77, anchor: .5, vertical: .68, zoom: 1.75 },
  { at: .023, time: 0, subject: .73, height: .77, anchor: .5, vertical: .68, zoom: 1.75 },
  { at: .092, time: .2, subject: .19, height: .58, anchor: .27, vertical: .57, zoom: 2.25 },
  { at: .231, time: .45, subject: .38, height: .56, anchor: .30, vertical: .57, zoom: 1.45 },
  { at: .337, time: .6, subject: .61, height: .60, anchor: .5, vertical: .60, zoom: 1.45 },
  { at: .416, time: .8, subject: .70, height: .53, anchor: .5, vertical: .55, zoom: 1.40 },
  { at: endingBeats.video, time: 1, subject: .72, height: .52, anchor: .5, vertical: .61, zoom: 1.12 },
  { at: 1.001, time: 1, subject: .72, height: .52, anchor: .5, vertical: .61, zoom: 1.12 },
];

export function EsportsHero() {
  const root = useRef<HTMLElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const ending = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const winner = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const foreground = useRef<HTMLDivElement>(null);
  const splitCopy = useRef<HTMLDivElement>(null);
  const backgroundDrift = useRef<HTMLDivElement>(null);
  const foregroundDrift = useRef<HTMLDivElement>(null);
  const titleDrift = useRef<HTMLDivElement>(null);
  const preferredMotion = useMotionPreference();
  const [override, setOverride] = useState<boolean | null>(null);
  const motion = override ?? preferredMotion;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const section = root.current;
    const media = video.current;
    const image = film.current;
    const text = copy.current;
    const front = foreground.current;
    const viewport = camera.current;
    if (!section || !media || !image || !text || !front || !viewport) return;
    gsap.registerPlugin(ScrollTrigger);
    const morph = text.querySelector<HTMLElement>("[aria-label]");
    const layers = text.querySelectorAll<HTMLElement>("[data-morph-layer]");
    if (layers[0]?.parentElement) layers[0].parentElement.style.filter = "none";
    const state = { progress: 0 };
    const clamp = gsap.utils.clamp(0, 1);
    let visible = true;
    let disposed = false;
    let target = 0;
    let renderedIndex = -1;
    let paintedIndex = -1;
    const mobile = () => window.innerWidth <= 600;
    let width = viewport.clientWidth;
    let height = viewport.clientHeight;
    let imageWidth = image.offsetWidth;
    let imageHeight = image.offsetHeight;
    const measure = () => { width = viewport.clientWidth; height = viewport.clientHeight; imageWidth = image.offsetWidth; imageHeight = image.offsetHeight; };
    media.pause();
    media.muted = true;
    const splitElement = splitCopy.current;

    const renderCopy = (progress: number) => {
      const index = Math.max(0, beats.findIndex((beat, i) => i < 5 && progress >= beat && progress < beats[i + 1]));
      const changed = renderedIndex !== index;
      // Hide the old owner before replacing its content, even on large jumps.
      if (changed) {
        gsap.set(text, { opacity: index === 0 && progress === 0 ? 1 : 0 });
      }
      const next = Math.min(index + 1, 4);
      if (layers.length === 2) {
        if (paintedIndex !== index || layers[0].textContent !== quotes[index] || !layers[0].querySelector(`.${styles.emphasis}`)) {
          paintedIndex = index;
          [index, next].forEach((quoteIndex, layerIndex) => {
            const [before, after] = quotes[quoteIndex].split(emphasis[quoteIndex]);
            const accent = document.createElement("span");
            accent.className = styles.emphasis;
            accent.textContent = emphasis[quoteIndex];
            layers[layerIndex].replaceChildren(document.createTextNode(before), accent, document.createTextNode(after));
          });
        }
        layers[0].style.opacity = "1";
        layers[1].style.opacity = "0";
        layers[0].style.filter = layers[1].style.filter = "none";
        gsap.set(layers, { yPercent: 0, scale: 1 });
      }
      if (changed) {
        renderedIndex = index;
        morph?.setAttribute("aria-label", quotes[index].replaceAll("\n", " "));
        section.dataset.quote = String(index + 1);
      }
      text.dataset.side = index === 0 || index === 4 ? "center" : "right";
      text.dataset.beat = String(index);
      const ease = gsap.parseEase("power2.inOut");
      const arrival = index === 0 ? 1 : ease(clamp((progress - beats[index]) / .025));
      const departure = index === 0 ? 1 - ease(clamp(progress / .028)) : index === 3 ? 1 - ease(clamp((progress - .409) / .026)) : index < 4 ? 1 - ease(clamp((progress - (beats[index + 1] - .03)) / .023)) : 1;
      const opacity = arrival * departure;
      const splitOpacity = index === 3 && !mobile() ? opacity : 0;
      const copyOpacity = index === 3 && !mobile() ? 0 : opacity;
      gsap.set(text, {
        left: mobile() ? "5%" : index === 0 || index === 4 ? "4%" : "44%",
        width: mobile() ? "90%" : index === 0 || index === 4 ? "92%" : "52%",
        top: `${mobile() ? index === 4 ? 40 : index === 0 ? 27 : 19 : index === 0 ? 26 : index === 1 ? 24 : index === 4 ? 30 : 29}%`,
        xPercent: 0,
        y: 0,
        scale: 1,
        opacity: copyOpacity,
      });
      // One scroll-owned state: no delayed fade can revive an earlier quote.
      gsap.set(splitElement, { y: 0, opacity: splitOpacity });
    };
    const seek = () => {
      if (disposed || !visible || document.hidden || !motion || media.seeking || !Number.isFinite(media.duration) || media.duration <= 0) return;
      if (Math.abs(media.currentTime - target) > .012) media.currentTime = target;
    };
    const paint = () => {
      if (disposed || !visible || document.hidden) return;
      const progress = clamp(state.progress);
      const nextIndex = shots.findIndex(shot => shot.at > progress);
      const nextShot = shots[nextIndex];
      const previous = shots[Math.max(0, nextIndex - 1)];
      const fraction = clamp((progress - previous.at) / Math.max(.001, nextShot.at - previous.at));
      const eased = motion ? gsap.parseEase("power2.inOut")(fraction) : 0;
      const mix = (a: number, b: number) => gsap.utils.interpolate(a, b, eased);
      const still = gsap.parseEase("power2.in")(clamp((progress - endingBeats.video) / .015));
      const handoffEnd = window.innerWidth < 1200 ? .56 : endingBeats.pngReady;
      const cutout = gsap.parseEase("power2.inOut")(clamp((progress - endingBeats.png) / (handoffEnd - endingBeats.png)));
      const narrow = 1 - clamp((progress - .023) / .066);
      const finale = clamp((progress - .317) / .106);
      const leftEdge = mobile() ? 0 : mix(previous.anchor, nextShot.anchor) < .4 ? 0 : 22 * Math.max(narrow, finale);
      const rightEdge = mobile() ? 100 : 100 - Math.max(narrow * 22, (1 - narrow) * (1 - finale) * 40, finale * 22);
      viewport.style.maskImage = `linear-gradient(90deg, transparent ${leftEdge}%, black ${leftEdge + 7}%, black ${rightEdge - 7}%, transparent ${rightEdge}%)`;
      section.dataset.scrollProgress = progress.toFixed(3);
      section.dataset.phase = progress < .023 ? "empty-podium" : progress < endingBeats.video ? "journey" : progress < endingBeats.png ? "video-end-hold" : progress < endingBeats.text ? "png-hold" : progress < endingBeats.lock - .0001 ? "text-hold" : "locked";
      const endTime = Math.max(0, (Number.isFinite(media.duration) ? media.duration : 5.04) - .005);
      target = gsap.utils.interpolate(previous.time, nextShot.time, fraction) * endTime;
      const endFraming = gsap.parseEase("power2.inOut")(clamp((progress - .416) / .084));
      const zoom = mix(previous.zoom, nextShot.zoom) * (mobile() ? 1.1 + endFraming * .25 : 1);
      const subject = mix(previous.subject, nextShot.subject);
      const anchor = mobile() ? progress > .036 && progress < .363 ? .45 : .5 : mix(previous.anchor, nextShot.anchor);
      const positioning = {
        xPercent: -50, yPercent: -50, rotation: 0, transformOrigin: "50% 50%", scale: zoom,
        x: (anchor - .5) * width + (.5 - subject) * imageWidth * zoom,
        y: (mix(previous.vertical, nextShot.vertical) - .5) * height + (.5 - mix(previous.height, nextShot.height)) * imageHeight * zoom,
      };
      gsap.set(image, positioning);
      gsap.set(front, positioning);
      gsap.set(ending.current, { opacity: still });
      // Keep the exact ungraded final frame beneath the matching foreground.
      gsap.set(opening.current, { opacity: motion ? 1 - clamp(media.currentTime / .25) : 1 });
      gsap.set(winner.current, { opacity: cutout });
      renderCopy(progress);
      seek();
    };
    let driver: gsap.core.Tween | undefined;
    const driftTweens: gsap.core.Tween[] = [];
    const driftTargets = [backgroundDrift.current, foregroundDrift.current, titleDrift.current].filter((node): node is HTMLDivElement => node !== null);
    const drift = driftTargets.map(node => {
      const x = gsap.quickTo(node, "x", { duration: .7, ease: "power3.out" });
      const y = gsap.quickTo(node, "y", { duration: .7, ease: "power3.out" });
      driftTweens.push(x.tween, y.tween);
      return { x, y };
    });
    const resetDrift = () => {
      if (!motion || !visible || document.hidden) {
        driftTweens.forEach(tween => tween.pause());
        gsap.set(driftTargets, { x: 0, y: 0 });
      } else drift.forEach(({ x, y }) => { x(0); y(0); });
    };
    const pointerMove = (event: PointerEvent) => {
      if (!motion || !visible || document.hidden || mobile() || event.pointerType !== "mouse") return;
      const bounds = viewport.getBoundingClientRect();
      const x = gsap.utils.clamp(-1, 1, (event.clientX - bounds.left) / bounds.width * 2 - 1) * 16;
      const y = gsap.utils.clamp(-1, 1, (event.clientY - bounds.top) / bounds.height * 2 - 1) * 12;
      drift.forEach(target => { target.x(x); target.y(y); });
    };
    const context = gsap.context(() => {
      driver = gsap.to(state, {
        progress: endingBeats.lock,
        ease: "none",
        onUpdate: paint,
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${Math.max(1, section.offsetHeight - window.innerHeight * 2.5)}`,
          scrub: motion ? .8 : true,
          invalidateOnRefresh: true,
          onRefresh: measure,
          onToggle: () => {
            section.dataset.animationActive = String(visible && motion && !document.hidden);
          },
        },
      });
    }, section);
    const trigger = driver?.scrollTrigger;
    trigger?.refresh();
    driver?.progress(trigger?.progress ?? 0);
    const seeked = () => {
      if (disposed || !visible || document.hidden) return;
      paint();
      seek();
    };
    const loaded = () => { if (!disposed) paint(); };
    const sync = () => {
      section.dataset.animationActive = String(visible && motion && !document.hidden);
      const scrub = trigger?.getTween();
      // ScrollTrigger returns 0 for a direct scrub (reduced motion).
      if (!visible || document.hidden) { if (scrub) scrub.pause(); media.pause(); driftTweens.forEach(tween => tween.pause()); gsap.set(driftTargets, { x: 0, y: 0 }); }
      else { trigger?.update(); if (scrub) scrub.play(); paint(); }
    };
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    const resize = new ResizeObserver(() => { measure(); paint(); });
    // Keep the route-controlled beat when the shared component settles its text
    // after a preference change. Observe content only, never GSAP style writes.
    const copyObserver = new MutationObserver(() => {
      if (layers[0]?.textContent !== quotes[paintedIndex] || !layers[0]?.querySelector(`.${styles.emphasis}`)) paint();
    });
    layers.forEach(layer => copyObserver.observe(layer, { childList: true, characterData: true, subtree: true }));
    resize.observe(viewport);
    observer.observe(section);
    section.addEventListener("pointermove", pointerMove, { passive: true });
    section.addEventListener("pointerleave", resetDrift);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("loadeddata", loaded);
    media.addEventListener("loadedmetadata", loaded);
    media.addEventListener("seeked", seeked);
    paint();
    // The shared inactive morph component settles its layers in its own effect.
    // Reapply the route's current beat after all mount/preference effects finish.
    const initialFrame = requestAnimationFrame(paint);
    return () => {
      disposed = true;
      cancelAnimationFrame(initialFrame);
      observer.disconnect();
      resize.disconnect();
      copyObserver.disconnect();
      section.removeEventListener("pointermove", pointerMove);
      section.removeEventListener("pointerleave", resetDrift);
      driftTweens.forEach(tween => tween.kill());
      gsap.set(driftTargets, { clearProps: "transform" });
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("loadeddata", loaded);
      media.removeEventListener("loadedmetadata", loaded);
      media.removeEventListener("seeked", seeked);
      media.pause();
      context.revert();
    };
  }, [motion]);

  return <section ref={root} className={styles.journey} data-nav-tone="dark" aria-label="INFIRALS Esports: the journey to your next win">
    <div className={styles.stage} role="group" aria-label="Scroll-controlled esports film" tabIndex={0} onKeyDown={event => {
      if (event.key === "Enter" && event.target === event.currentTarget) { event.preventDefault(); setOverride(!motion); }
    }}>
      <p className="sr-only">Scroll down to advance the film, or up to rewind. Page Down and Page Up work too. Press Enter while this journey is focused to {motion ? "pause" : "enable"} video motion.</p>
      <div ref={camera} className={styles.camera} data-parallax-layer="background">
        <div ref={backgroundDrift} className={styles.drift}>
        <div ref={film} className={styles.film}>
          <div ref={room} className={styles.room}>
          <video ref={video} className={styles.video} muted playsInline preload="auto" poster="/assets/esports/kling-start.jpg" aria-label="A competitor carries a trophy from the doorway to the winners’ podium" onError={() => setFailed(true)}>
            <source src="/assets/esports/kling-journey.mp4" type="video/mp4" />
          </video>
          <div ref={opening} className={styles.opening}><Image src="/assets/esports/kling-start.jpg" alt="" fill sizes="100vw" unoptimized /></div>
          <div ref={ending} className={styles.ending}><Image src="/assets/esports/kling-end.webp" alt="" fill sizes="100vw" unoptimized /></div>
          </div>
        </div>
        </div>
      </div>
      <div ref={titleDrift} className={styles.titleDrift}>
      <div ref={copy} className={styles.copy} data-side="center" data-parallax-layer="title">
        <h1 className={styles.quote}><MorphingText texts={quotes} active={false} className={styles.morph} /></h1>
      </div>
      <div ref={splitCopy} className={styles.splitCopy} aria-hidden="true"><span><b className={styles.emphasis}>PRESSURE</b><br />ON.</span><span>BACK<br />YOURSELF.</span></div>
      </div>
      <div className={styles.foregroundCamera} data-parallax-layer="foreground"><div ref={foregroundDrift} className={styles.drift}><div ref={foreground} className={styles.film}><div ref={winner} className={styles.winner}><Image src="/assets/esports/kling-end.webp" alt="" fill sizes="100vw" unoptimized /></div></div></div></div>
      {failed && <p className={styles.error} role="status">The film could not load. You can still scroll through the journey.</p>}
    </div>
  </section>;
}
