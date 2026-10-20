"use client";
import type { HTMLAttributes, Ref } from "react";

export function CreatorCardSurface({tone = "green", className = "", style, ...props}: HTMLAttributes<HTMLElement> & {tone?: "green" | "pink"; ref?: Ref<HTMLElement>}) {
  return <article {...props} className={`creator-slot creator-${tone} ${className}`} style={{backdropFilter:"blur(26px) saturate(180%)",WebkitBackdropFilter:"blur(26px) saturate(180%)",...style}}/>;
}
