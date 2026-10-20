"use client";

import { useId, type ReactNode } from "react";
import styles from "./liquid-glass-card.module.css";

/** Refracts the backdrop while keeping card content crisp. */
export function LiquidGlassCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const filterId = `liquid-glass-${useId().replace(/:/g, "")}`;
  return <div className={`${styles.card} ${className}`}>
    <svg className={styles.filters} aria-hidden="true" focusable="false">
      <defs><filter id={filterId} x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.003 0.007" numOctaves="1" result="turbulence" />
        <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="200" xChannelSelector="R" yChannelSelector="G" />
      </filter></defs>
    </svg>
    <div className={styles.bend} style={{ backdropFilter: `url(#${filterId}) blur(0.75px)`, WebkitBackdropFilter: `url(#${filterId}) blur(0.75px)` }} aria-hidden="true" />
    <div className={styles.face} aria-hidden="true" />
    <div className={styles.edge} aria-hidden="true" />
    <div className={styles.content}>{children}</div>
  </div>;
}
