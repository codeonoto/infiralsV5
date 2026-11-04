export type NavbarSurfaceRect = { left: number; right: number; top: number; bottom: number; radius: number };

/** Coordinates are relative to the paint surface, so a boundary can cross a glyph. */
export function navbarSurfacePath({ left, right, top, bottom, radius }: NavbarSurfaceRect) {
  const r = Math.max(0, Math.min(radius, (right - left) / 2, (bottom - top) / 2));
  return r > 0
    ? `M ${left + r} ${top} H ${right - r} A ${r} ${r} 0 0 1 ${right} ${top + r} V ${bottom} H ${left} V ${top + r} A ${r} ${r} 0 0 1 ${left + r} ${top} Z`
    : `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;
}

