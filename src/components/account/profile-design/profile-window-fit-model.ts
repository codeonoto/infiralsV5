export function profileWindowFit(viewportWidth: number, viewportHeight: number, coarsePointer = false) {
  const width = Math.max(1, viewportWidth);
  const height = Math.max(1, viewportHeight);
  const mobile = width < 768 || (coarsePointer && width <= 1023);
  const scale = mobile ? 1 : Math.min(1, width / 1600, height / 900);
  return { scale, height: height / scale };
}
