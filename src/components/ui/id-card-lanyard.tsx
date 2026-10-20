"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { YoutubeLogoIcon, InstagramLogoIcon, DiscordLogoIcon, XLogoIcon, GithubLogoIcon, LinkedinLogoIcon } from "@/components/brand-icons";
import type { TeamMember } from "@/content/team";
import { useMotionPreference } from "@/lib/motion-preference";
import { BrandLogo } from "@/components/brand-logo";
import styles from "./id-card-lanyard.module.css";

export interface IDCardLanyardProps {
  member: TeamMember;
  anchorSide?: "left" | "right" | "center";
}

// Section-local adaptation of the supplied hanging badge reference.
// Physics runs only while visible and moving; each instance owns its resources.
const socialIcons = { youtube: YoutubeLogoIcon, instagram: InstagramLogoIcon, discord: DiscordLogoIcon, twitter: XLogoIcon, github: GithubLogoIcon, linkedin: LinkedinLogoIcon };
const socialNames = { youtube: "YouTube", instagram: "Instagram", discord: "Discord", twitter: "X / Twitter", github: "GitHub", linkedin: "LinkedIn" };
export function IDCardLanyard({ member, anchorSide = "center" }: IDCardLanyardProps) {
  const { name, role, portrait, alias, realName, profileId, dob, dobPending, address, portraitOffset, socials } = member;
  const channelUrl = socials.find(social => social.platform === "youtube" && social.href !== "#")?.href || "https://www.youtube.com/@infirals";
  const channelLabel = name === "Beast" ? "INFIRALS" : alias;
  const enabled = useMotionPreference();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!stage || !canvas || !card) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const count = 13;
    const length = 112;
    let segment = length / (count - 1);
    const points = Array.from({ length: count }, (_, i) => ({ x: 0, y: 18 + i * segment, oldX: 0, oldY: 18 + i * segment }));
    let width = 0;
    let height = 0;
    let anchorX = 0;
    let angle = 0;
    let pointerVelocityX = 0;
    let pointerVelocityY = 0;
    let frame = 0;
    let lastTime = 0;
    let stillFrames = 0;
    let visible = false;
    let dragging = false;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let moved = 0;
    let offsetX = 0;
    let offsetY = 0;
    let dragX = 0;
    let dragY = 0;

    const paint = () => {
      context.clearRect(0, 0, width, height);
      for (const [color, thickness] of [["#00000020", 19], ["#171b19", 14], ["#ffffff24", 2]] as const) {
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < count - 1; i++) {
          context.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + points[i + 1].x) / 2, (points[i].y + points[i + 1].y) / 2);
        }
        context.lineTo(points[count - 1].x, points[count - 1].y + 12);
        context.strokeStyle = color;
        context.lineWidth = thickness;
        context.lineCap = "round";
        context.stroke();
      }
      const end = points[count - 1];
      const targetAngle = Math.max(-.6, Math.min(.6, Math.atan2(end.y - 18, end.x - anchorX) - Math.PI / 2));
      angle += (targetAngle - angle) * .22;
      card.style.left = `${end.x}px`;
      card.style.top = `${end.y}px`;
      card.style.transform = `translateX(-50%) rotate(${!enabled ? 0 : angle}rad)`;
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      stage.dataset.physics = "idle";
    };
    const tick = (time: number) => {
      frame = 0;
      if (!visible || document.hidden || !enabled) { stop(); return; }
      const delta = Math.min(1.5, lastTime ? (time - lastTime) / 16.667 : 1);
      lastTime = time;
      const previous = points.map(point => ({x:point.x,y:point.y}));
      if (!dragging) segment += (length / (count - 1) - segment) * .15 * delta;
      for (let i = 1; i < count; i++) {
        const point = points[i];
        if (dragging && i === count - 1) continue;
        const vx = (point.x - point.oldX) * .89;
        const vy = (point.y - point.oldY) * .89;
        point.oldX = point.x;
        point.oldY = point.y;
        point.x += vx * delta;
        point.y += vy * delta + .25 * delta * delta;
        if (i === count - 1) {
          point.x += (anchorX - point.x) * .06 * delta;
          point.y += (18 + length - point.y) * .06 * delta;
        }
      }
      for (let iteration = 0; iteration < 8; iteration++) {
        points[0].x = anchorX;
        points[0].y = 18;
        if (dragging) { points[count - 1].x = dragX; points[count - 1].y = dragY; }
        for (let i = 0; i < count - 1; i++) {
          const a = points[i];
          const b = points[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || .001;
          const correction = (distance - segment) / distance;
          const aLocked = i === 0;
          const bLocked = dragging && i === count - 2;
          const fraction = aLocked || bLocked ? 1 : .5;
          if (!aLocked) { a.x += dx * correction * fraction; a.y += dy * correction * fraction; }
          if (!bLocked) { b.x -= dx * correction * fraction; b.y -= dy * correction * fraction; }
        }
      }
      paint();
      const movement = points.reduce((sum,point,i) => sum + Math.abs(point.x - previous[i].x) + Math.abs(point.y - previous[i].y),0);
      const end = points[count - 1];
      const atRest = Math.hypot(end.x - anchorX,end.y - 18 - length) < 1;
      stillFrames = !dragging && atRest && movement < .18 ? stillFrames + 1 : 0;
      if (stillFrames > 18) { stop(); reset(); return; }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!visible || document.hidden || !enabled || frame) return;
      stillFrames = 0;
      stage.dataset.physics = "running";
      frame = requestAnimationFrame(tick);
    };
    const reset = () => {
      angle = 0;
      segment = length / (count - 1);
      for (let i = 0; i < count; i++) {
        points[i].x = points[i].oldX = anchorX;
        points[i].y = points[i].oldY = 18 + i * segment;
      }
      paint();
    };
    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      anchorX = width * (window.innerWidth <= 800 || anchorSide === "center" ? .5 : anchorSide === "left" ? .25 : .75);
      stage.style.setProperty("--anchor-x", `${anchorX}px`);
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      reset();
      wake();
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if ((event.target as HTMLElement).closest("a,button")) return;
      card.dataset.pointerFocus = "true";
      clearTilt();
      card.focus({preventScroll:true});
      dragging = true;
      pointerId = event.pointerId;
      card.setPointerCapture(pointerId);

      startX = event.clientX;
      startY = event.clientY;
      moved = 0;
      const rect = stage.getBoundingClientRect();
      const end = points[count - 1];
      offsetX = event.clientX - rect.left - end.x;
      offsetY = event.clientY - rect.top - end.y;
      dragX = end.x;
      dragY = end.y;
      pointerVelocityX = pointerVelocityY = 0;
      wake();
    };
    const move = (event: PointerEvent) => {
      if (!dragging) {
        if (!enabled || event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
        const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
        card.style.setProperty("--tilt-x", `${-y * 4}deg`);
        card.style.setProperty("--tilt-y", `${x * 5}deg`);
        return;
      }
      if (event.pointerId !== pointerId) return;
      moved = Math.max(moved, Math.hypot(event.clientX - startX, event.clientY - startY));
      const rect = stage.getBoundingClientRect();
      const nextX = event.clientX - rect.left - offsetX;
      const nextY = event.clientY - rect.top - offsetY;
      pointerVelocityX = Math.max(-20,Math.min(20,nextX - dragX));
      pointerVelocityY = Math.max(-20,Math.min(20,nextY - dragY));
      dragX = nextX;
      dragY = nextY;
      segment = Math.max(length, Math.hypot(dragX - anchorX, dragY - 18) * 1.04) / (count - 1);
      // Paint the endpoint immediately, so pointer tracking also works without motion.
      points[count - 1].x = dragX;
      points[count - 1].y = dragY;
      paint();
      wake();
    };
    const release = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      dragging = false;
      const end = points[count - 1];
      end.oldX = end.x - pointerVelocityX * .35;
      end.oldY = end.y - pointerVelocityY * .35;
      pointerId = -1;
      if (!enabled) reset();
      wake();
    };
    const click = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest("a,button")) return;
      if (event.detail === 0 || moved < 6) { setFlipped(value => !value);  }
      moved = 0;
    };
    const key = (event: KeyboardEvent) => {
      delete card.dataset.pointerFocus;
      if ((event.target as HTMLElement).closest("a,button")) return;
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setFlipped(value => !value);  return; }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) {
        event.preventDefault();

        if (event.key === "Home") reset();
        else {
          const end = points[count - 1];
          dragX = end.x + (event.key === "ArrowLeft" ? -72 : event.key === "ArrowRight" ? 72 : 0);
          dragY = end.y + (event.key === "ArrowUp" ? -48 : event.key === "ArrowDown" ? 48 : 0);
          segment = Math.max(length, Math.hypot(dragX - anchorX, dragY - 18) * 1.04) / (count - 1);
          end.x = dragX; end.y = dragY; paint(); wake();
        }
      }
    };
    const clearTilt = () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    };
    const blur = () => { delete card.dataset.pointerFocus; };
    const visibility = () => { if (document.hidden) stop(); else wake(); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      stage.dataset.visible = String(visible);
      if (visible) wake(); else { stop(); dragging = false; reset(); }
    }, { threshold: .05 });
    const sizing = new ResizeObserver(resize);
    resize();
    observer.observe(stage);
    sizing.observe(stage);
    card.addEventListener("pointerdown", down);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", clearTilt);
    card.addEventListener("blur", blur);
    card.addEventListener("pointerup", release);
    card.addEventListener("pointercancel", release);
    card.addEventListener("lostpointercapture", release);
    card.addEventListener("click", click);
    card.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop(); observer.disconnect(); sizing.disconnect();
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", clearTilt);
      card.removeEventListener("blur", blur);
      card.removeEventListener("pointerup", release);
      card.removeEventListener("pointercancel", release);
      card.removeEventListener("lostpointercapture", release);
      card.removeEventListener("click", click);
      card.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, anchorSide]);

  return <div className={styles.stage} ref={stageRef} data-visible="false" data-team-card={name}>
    <canvas ref={canvasRef} className={styles.rope} aria-hidden="true"/>
    <div className={styles.rail} aria-hidden="true"/>
    <div ref={cardRef} className={styles.card} role="group" tabIndex={0} aria-label={`${realName}, ${role}. Drag to move; arrow keys to move, Enter to flip, Home to reset.`} data-flipped={flipped}>
      <span className={styles.hoverTilt}><span className={styles.flipper} data-flipped={flipped}>
        <span className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
          <span className={styles.hole}/><span className={styles.holo}/>
          <span className={styles.header}><span className={styles.brand}><BrandLogo decorative/><b>INFIRALS<small>CORE TEAM</small></b></span><span className={styles.pillars}>PLAY<br/>CREATE<br/>BELONG</span></span>
          <span className={styles.idNumber}>ID: {profileId}</span>
          <span className={styles.photo}><Image src={portrait} alt={`${realName} illustrated portrait`} fill sizes="365px" draggable={false} style={{top:portraitOffset}}/></span>
          <strong className={styles.name}>{name}</strong><span className={styles.role}>{role}</span>
          <span className={styles.details}><span>TEAM<span>INFIRALS</span></span><span>REAL NAME<span>{realName}</span></span><span>ALIAS<span>{alias}</span></span><span>DOB<span>{dobPending ? "TBD" : dob}</span></span><span>ADDRESS<span>{address}</span></span></span>
          <span className={styles.footer}>PLAY <i>·</i> CREATE <i>·</i> BELONG<button type="button" aria-label={`Flip ${name} card`} onClick={() => {setFlipped(true);}} tabIndex={flipped ? -1 : 0}><ArrowClockwiseIcon size={14} aria-hidden="true"/></button></span>
        </span>
        <span className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
          <span className={styles.hole}/><span className={styles.holo}/>
          <span className={styles.barcode} aria-hidden="true">{Array.from({length:38},(_,i)=><i key={i} style={{height:(i*37)%100>40?"100%":"65%",width:i%3?2:3}}/>)}</span>
          <span className={styles.idNumber}>{profileId}</span><span className={styles.backLabel}>INFIRALS / CORE TEAM</span><strong className={styles.backName}>{realName}</strong><span className={styles.role}>{role} · {alias}</span>
          <span className={styles.socials}>{socials.filter(social => social.href !== "#").map(({platform,href}) => {const SocialIcon = socialIcons[platform]; return <a key={platform} href={href} target={href === "#" ? undefined : "_blank"} rel={href === "#" ? undefined : "noopener noreferrer"} title={href === "#" ? `${socialNames[platform]} link coming soon` : socialNames[platform]} aria-label={`${name} on ${socialNames[platform]}${href === "#" ? ", link coming soon" : ""}`} tabIndex={flipped ? 0 : -1} onClick={event => {if(href === "#") event.preventDefault();}}><SocialIcon size={23} aria-hidden="true" weight="fill"/></a>;})}</span>
          <span className={styles.qrBlock}><a href={channelUrl} target="_blank" rel="noopener noreferrer" tabIndex={flipped ? 0 : -1} aria-label={`Open ${channelLabel} YouTube channel`}><Image src={`/assets/team/qr/${name.toLowerCase()}.png`} width={128} height={128} alt={`Scan to open ${channelLabel} on YouTube`} unoptimized draggable={false}/></a><small>{channelLabel.toUpperCase()} / YOUTUBE</small></span>
          <span className={styles.footer}><button type="button" onClick={() => setFlipped(false)} aria-label={`Show ${name} card front`} tabIndex={flipped ? 0 : -1}><ArrowClockwiseIcon size={14} aria-hidden="true"/>RETURN TO FRONT</button></span>
        </span>
      </span></span>
    </div>
  </div>;
}
