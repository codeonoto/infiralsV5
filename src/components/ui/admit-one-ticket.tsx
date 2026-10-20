"use client";

import { useEffect, useId, useRef, useState } from "react";
import { m } from "motion/react";
import { creatorsTransition, useCreatorsMotion } from "@/components/creators/creators-ui-motion";
import { ShaderMount } from "@paper-design/shaders-react";
import { ditheringFragmentShader, type PaperShaderElement } from "@paper-design/shaders";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRightIcon, XIcon } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/brand-logo";
import { discordUrl } from "@/content/site";
import { useMotionPreference } from "@/lib/motion-preference";
import styles from "./admit-one-ticket.module.css";

// Bend only the pattern around the cursor; preserve the original dither pixel grid.
const interactiveTexture = ditheringFragmentShader
  .replace("uniform float u_time;", "uniform float u_time;\nuniform vec2 u_pointer;\nuniform float u_pointerStrength;")
  .replace("float shape = 0.;", `
  vec2 cursorDelta = gl_FragCoord.xy / u_resolution - u_pointer;
  cursorDelta.x *= u_resolution.x / u_resolution.y;
  float cursorFalloff = exp(-dot(cursorDelta, cursorDelta) * 18.);
  shapeUV += cursorDelta * cursorFalloff * u_pointerStrength * 600.;
  float shape = 0.;`);
const textureUniforms = {
  u_colorBack: [1, 241 / 255, 0, 1], u_colorFront: [209 / 255, 1, 202 / 255, 1],
  u_shape: 2, u_type: 1, u_pxSize: 0.5, u_originX: 0.5, u_originY: 0.5,
  u_worldWidth: 0, u_worldHeight: 0, u_fit: 2, u_scale: 1, u_rotation: 0,
  u_offsetX: 0, u_offsetY: 0, u_pointer: [0.5, 0.5], u_pointerStrength: 0,
};

// Geometry from the supplied ticket: 741 × 425, six circular cuts and a 562px stub.
export function ticketClipPath(width: number, height: number) {
  const r = 25 / 741 * width;
  const n = 21 / 741 * width;
  const p = 562 / 741 * width;
  return [`M ${r} 0`, `L ${p-n} 0`, `A ${n} ${n} 0 0 0 ${p+n} 0`, `L ${width-r} 0`, `A ${r} ${r} 0 0 0 ${width} ${r}`, `L ${width} ${height-r}`, `A ${r} ${r} 0 0 0 ${width-r} ${height}`, `L ${p+n} ${height}`, `A ${n} ${n} 0 0 0 ${p-n} ${height}`, `L ${r} ${height}`, `A ${r} ${r} 0 0 0 0 ${height-r}`, `L 0 ${r}`, `A ${r} ${r} 0 0 0 ${r} 0`, "Z"].join(" ");
}

export function AdmitOneTicket() {
  const clipId = `creator-ticket-${useId().replace(/:/g, "")}`;
  const motion = useMotionPreference();
  const uiMotion = useCreatorsMotion();
  const wrapper = useRef<HTMLDivElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const shader = useRef<PaperShaderElement>(null);
  const [textureReady, setTextureReady] = useState(false);
  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setTextureReady(true);
      observer.disconnect();
    }, { rootMargin: "300px", threshold: 0.01 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = wrapper.current;
    const card = ticket.current;
    if (!element || !card || !motion) return;
    let frame = 0;
    let hovered = false;
    let visible = true;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let tiltX = 0;
    let tiltY = 0;
    let strength = 0;
    const reset = () => {
      cancelAnimationFrame(frame); frame = 0; hovered = false;
      tiltX = tiltY = strength = 0;
      card.style.removeProperty("--ticket-tilt-x");
      card.style.removeProperty("--ticket-tilt-y");
      shader.current?.paperShaderMount?.setUniforms({ u_pointerStrength: 0 });
    };
    const tick = () => {
      frame = 0;
      if (!visible || document.hidden) { reset(); return; }
      const targetX = hovered ? -(pointerY * 2 - 1) * 6 : 0;
      const targetY = hovered ? (pointerX * 2 - 1) * 6 : 0;
      const targetStrength = hovered ? 1 : 0;
      tiltX += (targetX - tiltX) * 0.18;
      tiltY += (targetY - tiltY) * 0.18;
      strength += (targetStrength - strength) * 0.15;
      card.style.setProperty("--ticket-tilt-x", `${tiltX}deg`);
      card.style.setProperty("--ticket-tilt-y", `${tiltY}deg`);
      shader.current?.paperShaderMount?.setUniforms({ u_pointer: [pointerX, 1 - pointerY], u_pointerStrength: strength });
      if (Math.abs(targetX - tiltX) + Math.abs(targetY - tiltY) + Math.abs(targetStrength - strength) > 0.003) frame = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick); };
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = element.getBoundingClientRect();
      pointerX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      pointerY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      hovered = true; schedule();
    };
    const leave = () => { hovered = false; schedule(); };
    const hide = () => { if (document.hidden) reset(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (!visible) reset(); });
    observer.observe(element);
    element.addEventListener("pointerenter", move);
    element.addEventListener("pointermove", move, { passive: true });
    element.addEventListener("pointerleave", leave);
    element.addEventListener("pointercancel", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      reset(); observer.disconnect();
      element.removeEventListener("pointerenter", move);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("pointercancel", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [motion]);
  return <>
    <svg className={styles.geometry} aria-hidden="true"><defs><clipPath id={clipId} clipPathUnits="objectBoundingBox"><path d={ticketClipPath(741, 425)} transform="scale(0.0013495277 0.0023529412)" /></clipPath></defs></svg>
    <div ref={wrapper} className={styles.ticketFrame}><div ref={ticket} className={styles.ticket} style={{ clipPath: `url(#${clipId})` }}>
      {textureReady && <ShaderMount ref={shader} fragmentShader={interactiveTexture} uniforms={textureUniforms} className={styles.texture} speed={motion ? 0.4 : 0} minPixelRatio={1} maxPixelCount={1_500_000} aria-hidden="true" />}
      <div className={styles.copy}>
        <div className={styles.presenter}><BrandLogo decorative /> <span>INFIRALS PRESENTS<br />THE CREATOR PROGRAM</span></div>
        <h3>YOUR VOICE.<br />YOUR NEXT<br />CHAPTER.</h3>
        <p>Bring your ideas. Find your people.<br />Make something worth sharing.</p>
        <Dialog.Root><Dialog.Trigger asChild><m.button className={styles.button} initial={false} animate={{ y: 0, scale: 1, backgroundColor: "#000000" }} whileHover={{ y: uiMotion ? -2 : 0, backgroundColor: "#2f2f2f" }} whileFocus={{ y: uiMotion ? -2 : 0, backgroundColor: "#2f2f2f" }} whileTap={uiMotion ? { scale: 0.98 } : undefined} transition={{ ...creatorsTransition, duration: uiMotion ? 0.25 : 0 }}>Apply as a creator <ArrowUpRightIcon size={20} aria-hidden="true" /></m.button></Dialog.Trigger><Dialog.Portal>
          <Dialog.Overlay className="registration-overlay" />
          <Dialog.Content className={`registration-dialog ${styles.dialog}`}>
            <Dialog.Close className={styles.close} aria-label="Close creator application details"><XIcon size={24} aria-hidden="true" /></Dialog.Close>
            <span className={styles.status}>APPLICATIONS COMING SOON</span>
            <Dialog.Title>Your next chapter starts here.</Dialog.Title>
            <Dialog.Description>The dedicated creator application process is still being planned. Requirements, review timelines, and partnership terms will be shared when ready. Connect with INFIRALS on Discord in the meantime.</Dialog.Description>
            <a href={discordUrl} target="_blank" rel="noopener noreferrer">Connect on Discord <ArrowUpRightIcon size={20} aria-hidden="true" /></a>
          </Dialog.Content>
        </Dialog.Portal></Dialog.Root>
        <span className={styles.note}>APPLICATIONS COMING SOON · COMMUNITY OPEN</span>
      </div>
      <div className={styles.stub}><span className={styles.watermark} aria-hidden="true">CREATE</span><span className={styles.stubText}>CREATE WITH US</span></div>
    </div></div>
  </>;
}
