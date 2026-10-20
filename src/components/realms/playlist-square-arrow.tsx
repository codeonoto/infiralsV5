"use client";

import { type PointerEvent } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react";

export function PlaylistSquareArrow({ className = "" }: { className?: string }) {
  const enter = (event: PointerEvent<HTMLSpanElement>) => {
    const box = event.currentTarget;
    const bounds = box.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    box.style.setProperty("--fill-x", `${x}px`);
    box.style.setProperty("--fill-y", `${y}px`);
    box.style.setProperty("--fill-radius", `${Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y)) + 2}px`);
  };
  return <span className={`playlist-square-arrow ${className}`} onPointerEnter={enter} aria-hidden="true"><span className="playlist-arrow-loop"><ArrowUpRightIcon size={23} /><ArrowUpRightIcon size={23} /></span></span>;
}
