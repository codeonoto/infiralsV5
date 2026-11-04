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

export function setMenuFillOrigin(event: PointerEvent<HTMLElement>) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const row = target.closest<HTMLElement>(".desktop-dropdown-link, .mobile-menu-page-group > a");
  if (!row || !event.currentTarget.contains(row) || (event.relatedTarget instanceof Node && row.contains(event.relatedTarget))) return;
  const bounds = row.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  row.style.setProperty("--fill-x", `${x}px`);
  row.style.setProperty("--fill-y", `${y}px`);
  row.style.setProperty("--fill-radius", `${Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y)) + 2}px`);
}
