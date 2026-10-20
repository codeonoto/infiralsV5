"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { useMotionPreference } from "@/lib/motion-preference";

type MorphingTextProps = {
  texts: string[];
  className?: string;
  interval?: number;
  duration?: number;
  loop?: boolean;
};

// Blur and alpha-threshold blending turns one word into the next without a layout shift.
export function MorphingText({ texts, className = "", interval = .8, duration = .45, loop = true }: MorphingTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const filterId = `morph-${useId().replace(/:/g, "")}`;
  const motion = useMotionPreference();
  useEffect(() => {
    if (!motion || texts.length < 2 || !root.current) return;
    const element = root.current;
    const context = gsap.context(() => {
      const layers = element.querySelectorAll<HTMLElement>(".morph-word");
      const timeline = gsap.timeline({ repeat: loop ? -1 : 0 });
      const sequence = loop ? [...texts.slice(1), texts[0]] : texts.slice(1);
      sequence.forEach((word, index) => {
        const outgoing = layers[index % 2], incoming = layers[(index + 1) % 2];
        const blend = { fraction: 0 };
        timeline.fromTo(blend, { fraction: 0 }, {
          fraction: 1, duration, ease: "none",
          onStart: () => { incoming.textContent = word; },
          onUpdate: () => {
            const fraction = blend.fraction;
            // Nonlinear alpha keeps both glyph shapes visible through the threshold
            // while reciprocal blur joins them, rather than fading to an empty frame.
            incoming.style.filter = `blur(${Math.min(8 / Math.max(fraction, .001) - 8, 100)}px)`;
            incoming.style.opacity = String(Math.pow(fraction, .4));
            outgoing.style.filter = `blur(${Math.min(8 / Math.max(1 - fraction, .001) - 8, 100)}px)`;
            outgoing.style.opacity = String(Math.pow(1 - fraction, .4));
          },
          onComplete: () => {
            outgoing.style.opacity = "0";
            incoming.style.opacity = "1";
            incoming.style.filter = "blur(0px)";
          },
        }, `+=${interval}`);
      });
    }, element);
    return () => {
      context.revert();
      const layers = element.querySelectorAll<HTMLElement>(".morph-word");
      layers.forEach((layer, index) => {
        layer.textContent = texts[index] ?? texts[0];
        layer.style.opacity = index === 0 ? "1" : "0";
        layer.style.filter = "blur(0px)";
      });
    };
  }, [motion, texts, interval, duration, loop]);

  if (!texts.length) return null;
  const longest = texts.reduce((previous, word) => word.length > previous.length ? word : previous, texts[0]);
  return <span ref={root} className={`morphing-text ${className}`} aria-label={texts[0]}>
    <span className="morph-sizer" aria-hidden="true">{longest}</span>
    <span className="morph-glyphs" style={{ filter: motion ? `url(#${filterId})` : "none" }} aria-hidden="true">
      <span className="morph-word">{texts[0]}</span><span className="morph-word" style={{ opacity: 0 }}>{texts[1] ?? texts[0]}</span>
    </span>
    <svg className="morph-filter" aria-hidden="true"><defs><filter id={filterId} x="-20%" y="-50%" width="140%" height="200%" colorInterpolationFilters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"/></filter></defs></svg>
  </span>;
}
