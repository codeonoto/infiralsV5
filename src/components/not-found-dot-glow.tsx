"use client";

import { useEffect, useRef } from "react";

export function NotFoundDotGlow({ className }: { className: string }) {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = glow.current;
    const surface = element?.parentElement;
    if (!element || !surface) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = surface.getBoundingClientRect();
      element.style.setProperty("--dot-x", `${event.clientX - bounds.left}px`);
      element.style.setProperty("--dot-y", `${event.clientY - bounds.top}px`);
      element.style.opacity = "1";
    };
    const leave = () => { element.style.opacity = "0"; };
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerleave", leave);
    return () => {
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <div ref={glow} className={className} aria-hidden="true" />;
}
