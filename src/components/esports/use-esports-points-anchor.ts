import { useLayoutEffect, useRef } from "react";

export function useEsportsPointsAnchor(stageId?: string | null, date?: string) {
  const points = useRef<HTMLElement>(null);
  const previousTop = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const top = previousTop.current;
    if (top === undefined) return;
    previousTop.current = undefined;
    function restore() {
      if (!points.current || top === undefined) return;
      const difference = points.current.getBoundingClientRect().top - top;
      if (Math.abs(difference) > 1) window.scrollBy({ top: difference, behavior: "instant" });
    }
    restore();
    const frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [stageId, date]);

  return { points, rememberPointsPosition: () => { previousTop.current = points.current?.getBoundingClientRect().top; } };
}
