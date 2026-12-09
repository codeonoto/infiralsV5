"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import styles from "./draw-random-underline.module.css";

gsap.registerPlugin(DrawSVGPlugin);

// Hand-drawn organic underline strokes (cycles randomly on every hover and stays drawn in normal color on leave!)
const strokes = [
  "M5 20.9999C26.7762 16.2245 49.5532 11.5572 71.7979 14.6666C84.9553 16.5057 97.0392 21.8432 109.987 24.3888C116.413 25.6523 123.012 25.5143 129.042 22.6388C135.981 19.3303 142.586 15.1422 150.092 13.3333C156.799 11.7168 161.702 14.6225 167.887 16.8333C181.562 21.7212 194.975 22.6234 209.252 21.3888C224.678 20.0548 239.912 17.991 255.42 18.3055C272.027 18.6422 288.409 18.867 305 17.9999",
  "M5 29.5014C9.61174 24.4515 12.9521 17.9873 20.9532 17.5292C23.7742 17.3676 27.0987 17.7897 29.6575 19.0014C33.2644 20.7093 35.6481 24.0004 39.4178 25.5014C48.3911 29.0744 55.7503 25.7731 63.3048 21.0292C67.9902 18.0869 73.7668 16.1366 79.3721 17.8903C85.1682 19.7036 88.2173 26.2464 94.4121 27.2514C102.584 28.5771 107.023 25.5064 113.276 20.6125C119.927 15.4067 128.83 12.3333 137.249 15.0014C141.418 16.3225 143.116 18.7528 146.581 21.0014C149.621 22.9736 152.78 23.6197 156.284 24.2514C165.142 25.8479 172.315 17.5185 179.144 13.5014C184.459 10.3746 191.785 8.74853 195.868 14.5292C199.252 19.3205 205.597 22.9057 211.621 22.5014C215.553 22.2374 220.183 17.8356 222.979 15.5569C225.4 13.5845 227.457 11.1105 230.742 10.5292C232.718 10.1794 234.784 12.9691 236.164 14.0014C238.543 15.7801 240.717 18.4775 243.356 19.8903C249.488 23.1729 255.706 21.2551 261.079 18.0014C266.571 14.6754 270.439 11.5202 277.146 13.6125C280.725 14.7289 283.221 17.209 286.393 19.0014C292.321 22.3517 298.255 22.5014 305 22.5014",
  "M4.99805 20.9998C65.6267 17.4649 126.268 13.845 187.208 12.8887C226.483 12.2723 265.751 13.2796 304.998 13.9998",
  "M6 16.5C58 24.5 112 27 166 19.5C214 12.8 260 11.5 304 18.5",
  "M6 23C46 13.5 94 11 142 18.5C192 26.2 246 25 304 14.5",
] as const;

type DrawUnderlineLinkProps = Omit<ComponentPropsWithoutRef<"a">, "children"> & {
  label: string;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function DrawUnderlineLink({ label, leading, trailing, ...props }: DrawUnderlineLinkProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const link = linkRef.current;
    const stroke = strokeRef.current;
    if (!link || !stroke) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let currentStroke = 2;
    let hovered = false;
    let focused = false;
    let active = false;
    let tween: gsap.core.Tween | undefined;

    const pickNextStroke = () => {
      let candidate = Math.floor(Math.random() * strokes.length);
      if (candidate === currentStroke) {
        candidate = (currentStroke + 1 + Math.floor(Math.random() * (strokes.length - 1))) % strokes.length;
      }
      currentStroke = candidate;
      return strokes[candidate];
    };

    const sync = () => {
      const shouldDraw = hovered || focused;
      if (active === shouldDraw) return;

      active = shouldDraw;
      link.toggleAttribute("data-draw-active", active);
      tween?.kill();

      if (active) {
        // Draw a brand-new random hand-drawn stroke in accent color on every hover!
        stroke.setAttribute("d", pickNextStroke());
        tween = gsap.fromTo(
          stroke,
          { drawSVG: "0% 0%" },
          {
            drawSVG: "100%",
            duration: reducedMotion.matches ? 0.18 : 0.52,
            ease: "power2.out",
          },
        );
        return;
      }

      // On mouseleave: KEEP the newly drawn random stroke persisted in resting ink color!
      tween = gsap.to(stroke, {
        drawSVG: "100%",
        duration: reducedMotion.matches ? 0.12 : 0.24,
        ease: "power1.out",
      });
    };

    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      hovered = event.type === "pointerenter";
      sync();
    };

    const handleFocus = (event: FocusEvent) => {
      focused = event.type === "focus" && link.matches(":focus-visible");
      sync();
    };

    link.addEventListener("pointerenter", handlePointer);
    link.addEventListener("pointerleave", handlePointer);
    link.addEventListener("focus", handleFocus);
    link.addEventListener("blur", handleFocus);

    return () => {
      tween?.kill();
      link.removeAttribute("data-draw-active");
      stroke.removeAttribute("style");
      link.removeEventListener("pointerenter", handlePointer);
      link.removeEventListener("pointerleave", handlePointer);
      link.removeEventListener("focus", handleFocus);
      link.removeEventListener("blur", handleFocus);
    };
  }, []);

  return (
    <a {...props} ref={linkRef}>
      {leading}
      <span className={styles.label}>
        {label}
        <svg className={styles.underline} viewBox="0 0 310 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path
            className={styles.stroke}
            ref={strokeRef}
            data-underline-stroke
            d={strokes[2]}
            strokeWidth="4.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {trailing}
    </a>
  );
}
