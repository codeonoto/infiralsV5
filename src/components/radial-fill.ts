import type { PointerEvent } from "react";

export function setRadialFillOrigin(event: PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  const radius = Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y));
  card.style.setProperty("--fill-x", `${x}px`);
  card.style.setProperty("--fill-y", `${y}px`);
  card.style.setProperty("--fill-radius", `${radius + 2}px`);
}
