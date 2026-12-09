import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import styles from "./launch.module.css";

export function MarkerUnderline({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 280 18"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        data-draw-underline
        d="M4 12C83 6.5 184 6 276 10.5"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandHighlight({
  children,
  tone = "yellow",
}: {
  children: ReactNode;
  tone?: "yellow" | "peach";
}) {
  const fill = tone === "yellow" ? "#f9dc6a" : "#fdd5ad";
  const edge = tone === "yellow" ? "#f4cb42" : "#f7be88";
  return (
    <span className={styles.inkHighlight} data-tone={tone}>
      <svg
        className={styles.inkHighlightSvg}
        data-ink-highlight
        viewBox="0 0 220 34"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M5 13.5C38 9.2 88 8.4 139 9.8C171 10.7 197 9.4 214 11.4C217.5 11.8 218.2 21.8 215 24.4C198 26.9 156 26.2 111 26.8C67 27.3 25 27.9 6.5 25.2C2.4 24.6 2.1 14.1 5 13.5Z"
          fill={fill}
          fillOpacity="0.72"
        />
        <path
          d="M12 18.8C54 15.8 124 15.3 207 17.5"
          stroke={edge}
          strokeOpacity="0.45"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      <span className={styles.inkHighlightLabel}>{children}</span>
    </span>
  );
}

export function HandSquiggleUnderline({ children }: { children: ReactNode }) {
  return (
    <span className={styles.inkSquiggleWrap}>
      <span>{children}</span>
      <svg
        className={styles.inkSquiggleSvg}
        viewBox="0 0 260 14"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          data-ink-squiggle
          d="M3 8.5C15 4.2 25 11.2 38 7.5C51 3.8 62 10.9 75 7.4C88 3.9 99 10.6 113 7.2C127 3.8 139 10.5 153 7.1C167 3.7 179 10.4 194 7.2C208 4 221 10.4 235 7.2C244 5.1 251 6.8 257 7.6"
          stroke="#ef8a3a"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function HandHeart({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.inkDoodle} ${styles.inkHeart} ${className}`.trim()}
      data-ink-pop
      viewBox="0 0 36 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M17.8 29.8C16.2 28.4 6.6 21.1 4.2 14.3C2.5 9.6 5.2 4.6 10.1 4.3C13.7 4.1 16.4 6.5 17.9 9.3C19.6 6.1 22.8 3.7 26.6 4.4C31.4 5.2 33.4 10.2 31.3 14.9C28.4 21.2 19.6 28.1 17.8 29.8Z"
        fill="#ea4335"
        fillOpacity="0.92"
      />
      <path
        d="M17.7 29.2C15.9 27.6 7.1 20.8 4.8 14.1C3.3 9.8 5.9 5.3 10.3 5.1C13.7 4.9 16.1 7.2 17.7 9.9C19.5 6.8 22.6 4.6 26.1 5.2C30.4 6 32.3 10.5 30.4 14.8C27.8 20.6 19.5 27.5 17.7 29.2Z"
        stroke="#c52e22"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.2 8.7C8.4 9.5 7.4 11.4 7.7 13.5"
        stroke="#ff9c8e"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandSmiley({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.inkDoodle} ${styles.inkSmiley} ${className}`.trim()}
      data-ink-pop
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M18.4 4.2C26.1 3.9 32.2 9.6 31.9 17.8C31.6 25.8 25.8 31.7 17.7 31.8C9.8 31.9 3.9 26.1 4.2 18.1C4.5 10.1 10.5 4.5 18.4 4.2Z"
        fill="#f7c945"
        stroke="#d89d1c"
        strokeWidth="1.15"
      />
      <circle cx="13.5" cy="14.9" r="1.45" fill="#2c221b" />
      <circle cx="22.4" cy="14.5" r="1.45" fill="#2c221b" />
      <path
        d="M11.8 20.4C13.6 24.4 21.8 24.7 24.4 20.1"
        stroke="#2c221b"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandSparkles({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.inkDoodle} ${styles.inkSparkles} ${className}`.trim()}
      data-ink-pop
      viewBox="0 0 38 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M14.5 4.5C15.1 10.2 16.4 11.8 22 12.6C16.5 13.4 15.1 15 14.5 20.8C13.7 15.1 12.3 13.5 6.8 12.6C12.2 11.7 13.6 10.1 14.5 4.5Z"
        fill="#fad65c"
        stroke="#2c221b"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M27.2 15.4C27.6 19.2 28.4 20.2 32.1 20.8C28.4 21.3 27.6 22.3 27.2 26.1C26.7 22.4 25.8 21.3 22.2 20.8C25.8 20.2 26.7 19.1 27.2 15.4Z"
        fill="#fad65c"
        stroke="#2c221b"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HandNoteDoodle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.inkDoodle} ${styles.inkSketch} ${className}`.trim()}
      data-ink-pop
      viewBox="0 0 58 38"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6.5 10.5C18.5 9.2 31.2 9.4 44.5 10.3C45.3 16.6 45 23.8 44.1 30.8C31.2 31.6 18.8 31.4 6.2 30.5C5.6 23.7 5.8 17.1 6.5 10.5Z"
        fill="#fffaf1"
        stroke="#e07d34"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 15.4C18 14.9 24.4 15.1 30.2 15.5M11.6 20.1C20.5 19.7 29.6 20 38.6 20.4M11.8 25.1C18.2 24.8 24.2 25.1 32.5 25.4"
        stroke="#2c221b"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M49.5 7.4L52.6 4.4M51.4 12.6L55.2 11.7M47.8 17.4L50.8 18.9"
        stroke="#f1a64b"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandBookDoodle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.inkDoodle} ${styles.inkSketch} ${className}`.trim()}
      data-ink-pop
      viewBox="0 0 58 36"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 11.2C14.5 9.4 21.5 10.2 26.5 13.6V29.2C21.2 26.5 14.3 25.8 6.8 27.6L7 11.2Z"
        fill="#fffaf1"
        stroke="#e07d34"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M46.2 11.2C38.7 9.4 31.6 10.2 26.5 13.6V29.2C31.8 26.5 38.8 25.8 46.4 27.6L46.2 11.2Z"
        fill="#fffaf1"
        stroke="#e07d34"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M11.8 16.2C15.5 15.6 19.1 16 22.1 17.2M11.8 21.1C15.6 20.5 19.2 20.9 22.2 22M31.2 17.2C34.4 16 38.1 15.6 41.6 16.2M31.2 22C34.4 20.9 38.1 20.5 41.6 21.1"
        stroke="#2c221b"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M50.2 7.5L53.4 4.8M51.7 13.5L55.3 13"
        stroke="#f1a64b"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandCurvedArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 68 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 24.5C18.5 11.2 38.2 8.4 61 17.5M53.5 11.2L62.2 17.8L52.2 22.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LeatherDebossMark({ className = "" }: { className?: string }) {
  return (
    <span className={`${styles.leatherDeboss} ${className}`.trim()} aria-hidden="true">
      <BrandLogo decorative inline className={styles.leatherDebossSvg} />
    </span>
  );
}
