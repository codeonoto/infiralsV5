"use client";

import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties } from "react";
import { getSvgPath } from "figma-squircle";
import { cn } from "@/lib/utils";
import styles from "./profile-card-component.module.css";

export type ProfileCardTone = "cream" | "yellow" | "charcoal" | "sage";

export type ProfileCardComponentProps = ComponentPropsWithoutRef<"section"> & {
  tone?: ProfileCardTone;
  cornerRadius?: number;
};

/** Shared card paint stays separate so artwork and focus rings can extend outside. */
export function ProfileCardComponent({
  tone = "cream",
  cornerRadius = 32,
  className,
  children,
  style,
  ...props
}: ProfileCardComponentProps) {
  const ref = useRef<HTMLElement>(null);
  const [clipPath, setClipPath] = useState<string>();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let previousSize = "";
    const observer = new ResizeObserver(() => {
      const width = Math.round(element.clientWidth);
      const height = Math.round(element.clientHeight);
      const size = `${width}:${height}`;
      if (!width || !height || previousSize === size) return;
      previousSize = size;
      const path = getSvgPath({ width, height, cornerRadius, cornerSmoothing: 0.8, preserveSmoothing: true });
      setClipPath(`path('${path}')`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [cornerRadius]);

  return (
    <section
      ref={ref}
      className={cn(styles.card, className)}
      data-profile-card={tone}
      style={{ "--profile-radius": `${cornerRadius}px`, ...style } as CSSProperties}
      {...props}
    >
      <div className={styles.shadow} aria-hidden="true" />
      <div className={styles.surface} style={{ clipPath }} aria-hidden="true" />
      {children}
    </section>
  );
}
