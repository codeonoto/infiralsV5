"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { DrawUnderlineLink } from "@/components/ui/draw-random-underline";
import { useMotionPreference } from "@/lib/motion-preference";
import { DiaryPageHeader } from "./diary-header";
import {
  HandBookDoodle,
  HandHeart,
  HandHighlight,
  HandNoteDoodle,
  HandSmiley,
  HandSparkles,
  HandSquiggleUnderline,
} from "./hand-drawn";
import { assetPath, xSkillUrl } from "./study-links";
import styles from "./launch.module.css";

interface DoodleItem {
  id: string;
  label: string;
  posClass: string;
  svg: React.ReactNode;
}

const CRAFT_DOODLES: readonly DoodleItem[] = [
  {
    id: "hinglish",
    label: "Hinglish intuition notes",
    posClass: styles.doodlePos1,
    svg: (
      <svg viewBox="0 0 54 44" fill="none" aria-hidden="true">
        <path d="M6 10C6 6.8 8.6 5 12 5H42C45.4 5 48 6.8 48 10V26C48 29.2 45.4 31 42 31H21L12 39V31H11C7.8 31 6 29.2 6 26V10Z" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 14.5H37M14 21.5H29" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "code",
    label: "copyable code + real output",
    posClass: styles.doodlePos2,
    svg: (
      <svg viewBox="0 0 56 44" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="48" height="34" rx="6" stroke="currentColor" strokeWidth="2.1" />
        <path d="M5 14H51" stroke="currentColor" strokeWidth="1.8" />
        <path d="M15 22L20 26.5L15 31M25 31H36" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "omr",
    label: "+4 / -1 OMR tickets",
    posClass: styles.doodlePos3,
    svg: (
      <svg viewBox="0 0 54 46" fill="none" aria-hidden="true">
        <rect x="6" y="4" width="42" height="38" rx="5" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="17" cy="15" r="3.5" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="27" cy="15" r="3.5" fill="currentColor" />
        <circle cx="37" cy="15" r="3.5" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="17" cy="28" r="3.5" fill="currentColor" />
        <circle cx="27" cy="28" r="3.5" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="37" cy="28" r="3.5" stroke="currentColor" strokeWidth="1.9" />
      </svg>
    ),
  },
  {
    id: "split",
    label: "split-view marking keys",
    posClass: styles.doodlePos4,
    svg: (
      <svg viewBox="0 0 56 44" fill="none" aria-hidden="true">
        <rect x="5" y="6" width="46" height="32" rx="5" stroke="currentColor" strokeWidth="2.1" />
        <path d="M28 6V38" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
        <path d="M11 15H22M11 22H21M11 29H19" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M34 17L37.5 20.5L44 13.5M34 27H44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "theme",
    label: "Day & Night paper modes",
    posClass: styles.doodlePos5,
    svg: (
      <svg viewBox="0 0 54 44" fill="none" aria-hidden="true">
        <circle cx="20" cy="22" r="8" stroke="currentColor" strokeWidth="2.1" />
        <path d="M20 8V10.5M20 33.5V36M6 22H8.5M31.5 22H33M10.5 12.5L12.5 14.5M27.5 29.5L29.5 31.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M40 13C36 14.8 34.5 19.8 36.6 24C38.6 28.2 43.4 29.7 47.2 28C45.2 31.8 40.3 33.4 36.2 31.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "pdf",
    label: "1-click clean PDF print",
    posClass: styles.doodlePos6,
    svg: (
      <svg viewBox="0 0 54 46" fill="none" aria-hidden="true">
        <path d="M16 14V6H38V14" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
        <rect x="8" y="14" width="38" height="17" rx="4" stroke="currentColor" strokeWidth="2.1" />
        <path d="M16 26H38V40H16V26Z" fill="var(--paper)" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M21 32H33M21 36H29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "rooms",
    label: "3 walkable 3D rooms",
    posClass: styles.doodlePos7,
    svg: (
      <svg viewBox="0 0 54 46" fill="none" aria-hidden="true">
        <path d="M27 5L47 15.5V33.5L27 43L7 33.5V15.5L27 5Z" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M27 24V43M27 24L47 15.5M27 24L7 15.5" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "dock",
    label: "5-tab mobile thumb dock",
    posClass: styles.doodlePos8,
    svg: (
      <svg viewBox="0 0 44 48" fill="none" aria-hidden="true">
        <rect x="9" y="4" width="26" height="40" rx="5" stroke="currentColor" strokeWidth="2.1" />
        <path d="M10 35H34" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="15" cy="39.5" r="1.4" fill="currentColor" />
        <circle cx="22" cy="39.5" r="1.4" fill="currentColor" />
        <circle cx="29" cy="39.5" r="1.4" fill="currentColor" />
        <path d="M15 13H29M15 20H25" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
];

const NO_LIST_ITEMS = [
  "no login wall to read",
  "no paywalled past papers",
  "no ad-farm PDF mirrors",
  "no affiliate book spam",
  "no leaked answer keys",
] as const;

const RED_CUT_STROKES = [
  "M3 9.5C58 6.8 134 11.2 217 8.4",
  "M4 10.2C70 12 146 6.8 216 9.6",
  "M3 8.8C64 11.4 140 7.6 217 10.1",
  "M4 10.6C74 7.4 150 11.6 216 8.6",
  "M3 9.2C66 8 142 10.8 217 8.2",
] as const;

const DESK_STICKY_NOTES = [
  {
    id: "open",
    num: "01",
    tag: "OPEN BY DEFAULT",
    title: "Read first, sign in only when you want",
    body: "All 955 chapters, 691 quizzes, 128 official past papers, and 41 curated books open directly with zero account gate or chapter limit.",
    foot: "Zero login wall · Day & Night paper",
    tone: "yellow",
  },
  {
    id: "verified",
    num: "02",
    tag: "VERIFIED SOURCES",
    title: "Real compiler outputs and official keys",
    body: "Coding examples pair copyable snippets with verified terminal runs. Board and entrance papers match official CBSE, NCERT, NTA, and IIT marking schemes.",
    foot: "124 paired examiner keys · Verified outputs",
    tone: "mint",
  },
  {
    id: "courses",
    num: "03",
    tag: "PLANNED · /COURSES",
    title: "Guided video tracks coming next",
    body: "Structured chapter courses and guided learning paths are planned next with the same quiet stationery layout and zero popup clutter.",
    foot: "Planned · Clearly marked before release",
    tone: "peach",
  },
  {
    id: "doubts",
    num: "04",
    tag: "PLANNED · /DOUBT & COINS",
    title: "Doubt desk and shared INFIRALS wallet",
    body: "Curated and AI doubt solving plus a shared INFIRALS Coins wallet are in planning, keeping every roadmap item honest until it ships.",
    foot: "Planned · Built under one INFIRALS SSO",
    tone: "lavender",
  },
] as const;

interface FaqEntry {
  num: string;
  qLead: string;
  qAccent: string;
  renderAnswer: () => React.ReactNode;
}

const SPREAD_1_ITEMS: readonly FaqEntry[] = [
  {
    num: "01",
    qLead: "Is xSkill really free, or is there a ",
    qAccent: "hidden paywall?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          Every public shelf stays <HandHighlight tone="yellow">free and open</HandHighlight> to study on.
          <HandHeart />
        </p>
        <p className={styles.handLine}>
          All 955 notes, 691 quizzes, 10 OMR mocks, 128 past papers, and 41 books{" "}
          <HandBookDoodle /> open right away.
        </p>
        <p className={styles.handLine}>
          <HandSquiggleUnderline>No paywall later</HandSquiggleUnderline> and no ad-farm links.
          <HandSparkles />
        </p>
      </>
    ),
  },
  {
    num: "02",
    qLead: "Do I need an account to ",
    qAccent: "read or practice?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          Not at all. Open any chapter, export PDFs, or sit a mock{" "}
          <HandHighlight tone="yellow">without signing in.</HandHighlight>
          <HandSmiley />
        </p>
        <p className={styles.handLine}>
          Your free <span className={styles.inkBrand}>INFIRALS</span> login stays optional and unlocks{" "}
          <HandHighlight tone="peach">Study Studio</HandHighlight> trackers and bookmarks.
        </p>
        <p className={styles.handLine}>
          <HandSquiggleUnderline>Study first, save later</HandSquiggleUnderline> whenever you feel ready.
        </p>
      </>
    ),
  },
  {
    num: "03",
    qLead: "Which classes, exams, and coding tracks are ",
    qAccent: "live today?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          Right now <HandHighlight tone="yellow">22 subjects (955 chapters)</HandHighlight> are live for Classes 8, 11, and 12 PCMB.
          <HandNoteDoodle />
        </p>
        <p className={styles.handLine}>
          Plus 6 coding tracks: <span className={styles.inkOrange}>C, C++, Java, JS, Python, and SQL</span> with real outputs.
        </p>
        <p className={styles.handLine}>
          PYQs cover CBSE 10 &amp; 12, <HandHighlight tone="peach">JEE Main, NCERT, and GATE CS</HandHighlight>.
          <HandSparkles />
        </p>
      </>
    ),
  },
];

const SPREAD_2_ITEMS: readonly FaqEntry[] = [
  {
    num: "04",
    qLead: "Are past papers and marking schemes ",
    qAccent: "verified official?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          Yes. Every paper comes straight from <HandHighlight tone="yellow">official CBSE, NCERT, NTA, and IIT</HandHighlight> archives.
          <HandBookDoodle />
        </p>
        <p className={styles.handLine}>
          124 of 128 papers carry paired <span className={styles.inkOrange}>official marking schemes</span> or final keys.
        </p>
        <p className={styles.handLine}>
          <HandSquiggleUnderline>Read both side by side</HandSquiggleUnderline> inside the Split View reader.
          <HandSmiley />
        </p>
      </>
    ),
  },
  {
    num: "05",
    qLead: "How does my ",
    qAccent: "INFIRALS account connect?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          xSkill runs on <HandHighlight tone="yellow">shared INFIRALS SSO</HandHighlight> across infirals.in and xskill.infirals.in.
          <HandHeart />
        </p>
        <p className={styles.handLine}>
          One free account signs you into both with <span className={styles.inkOrange}>no second password</span> needed.
        </p>
        <p className={styles.handLine}>
          Your <HandHighlight tone="peach">vault, timetable, and mock history</HandHighlight> stay synced cleanly.
        </p>
      </>
    ),
  },
  {
    num: "06",
    qLead: "What is planned for ",
    qAccent: "upcoming updates?",
    renderAnswer: () => (
      <>
        <p className={styles.handLine}>
          Next up: <HandHighlight tone="peach">Video Courses (/courses)</HandHighlight> and{" "}
          <HandHighlight tone="yellow">Doubt Solving (/doubt)</HandHighlight>.
          <HandSparkles />
        </p>
        <p className={styles.handLine}>
          A shared <span className={styles.inkBrand}>INFIRALS</span> Coins wallet and broader exam tracks are also in planning.
        </p>
        <p className={styles.handLine}>
          <HandSquiggleUnderline>Everything planned stays marked</HandSquiggleUnderline> clearly until launch.
        </p>
      </>
    ),
  },
];

const FAQ_SPIRAL_COUNT = 14;

/** Client DualArrow reusing exact Hero diagonal arrow glide */
function ClientDualArrow({ size = 15 }: { size?: number }) {
  return (
    <span className={styles.dualArrow} aria-hidden="true">
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowPrimary} />
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowClone} />
    </span>
  );
}

/** Interactive flat walnut desk + architectural green cutting-mat CTA with Hero stationery objects (individual hover only!) */
function CuttingMatDeskCta() {
  const deskRef = useRef<HTMLDivElement>(null);
  const motionEnabled = useMotionPreference();

  // Individual hover-only tactile lift & gentle wiggle on whichever stationery tool the user hovers
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;

    const props = Array.from(desk.querySelectorAll<HTMLElement>("[data-mat-prop]"));
    if (!props.length) return;

    const cleanups: Array<() => void> = [];

    for (const el of props) {
      const baseRot = Number(el.dataset.matBaseRot ?? "0");
      const hoverLift = Number(el.dataset.matLift ?? "-10");
      const hoverShiftX = Number(el.dataset.matShiftX ?? "6");
      const hoverRotDelta = Number(el.dataset.matRot ?? "6");

      gsap.set(el, { rotation: baseRot, x: 0, y: 0, scale: 1 });

      if (!motionEnabled) continue;

      const onEnter = () => {
        gsap.to(el, {
          x: hoverShiftX,
          y: hoverLift,
          rotation: baseRot + hoverRotDelta,
          scale: 1.06,
          duration: 0.42,
          ease: "back.out(1.7)",
          overwrite: "auto",
        });
      };

      const onLeave = () => {
        gsap.to(el, {
          x: 0,
          y: 0,
          rotation: baseRot,
          scale: 1,
          duration: 0.46,
          ease: "power3.out",
          overwrite: "auto",
        });
      };

      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", onLeave);
      });
    }

    return () => {
      cleanups.forEach(fn => fn());
      gsap.killTweensOf(props);
      gsap.set(props, { clearProps: "transform" });
    };
  }, [motionEnabled]);

  return (
    <section id="launch-cta" className={styles.cuttingDeskSection} aria-labelledby="launch-cta-heading">
      <div ref={deskRef} className={styles.cuttingDeskWood}>
        {/* Architectural Green Cutting-Mat Board grounded cleanly on a calm, flat matte walnut table */}
        <div className={styles.cuttingMatBoard}>
          <span className={styles.cuttingMatGrid} aria-hidden="true" />
          <span className={styles.cuttingMatRulerTop} aria-hidden="true" />
          <span className={styles.cuttingMatRulerLeft} aria-hidden="true" />
          <span className={styles.cuttingMatSunlight} aria-hidden="true" />

          {/* Individual Hover-Reactive Stationery Objects (Hero birch ruler, compass, yellow HB pencil, kraft eraser + clips & cutter) */}
          <div
            className={`${styles.matProp} ${styles.ctaPropRuler}`}
            data-mat-prop
            data-mat-base-rot="-6"
            data-mat-lift="-10"
            data-mat-shift-x="-6"
            data-mat-rot="-4"
            aria-hidden="true"
          >
            <svg viewBox="0 0 56 268" fill="none">
              <defs>
                <linearGradient id="ctaWoodRulerV" x1="0" y1="0" x2="56" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ecd0a2" />
                  <stop offset="50%" stopColor="#dfb980" />
                  <stop offset="100%" stopColor="#c79c60" />
                </linearGradient>
              </defs>
              <rect x="4" y="2" width="46" height="264" rx="5" fill="url(#ctaWoodRulerV)" stroke="#8b6637" strokeWidth="1.2" />
              <line x1="9" y1="6" x2="9" y2="262" stroke="#f7e4c1" strokeOpacity="0.65" strokeWidth="1" />
              <rect x="44" y="3" width="5" height="262" rx="1.5" fill="#b48a4e" fillOpacity="0.38" />
              {Array.from({ length: 25 }).map((_, i) => {
                const y = 14 + i * 10;
                const isMajor = i % 2 === 0;
                return (
                  <g key={i}>
                    <line
                      x1={49.5}
                      y1={y}
                      x2={isMajor ? 36 : 41.5}
                      y2={y}
                      stroke="#533a1c"
                      strokeWidth={isMajor ? 1.15 : 0.85}
                      strokeOpacity={isMajor ? 0.85 : 0.55}
                    />
                    {isMajor && i / 2 <= 12 && (
                      <text
                        x={28}
                        y={y + 2.5}
                        textAnchor="middle"
                        fill="#5a3f1f"
                        fillOpacity="0.72"
                        fontSize="7.2"
                        fontFamily="ui-monospace, monospace"
                      >
                        {i / 2}
                      </text>
                    )}
                  </g>
                );
              })}
              <text
                x="16"
                y="134"
                textAnchor="middle"
                fill="#6b4b25"
                fillOpacity="0.54"
                fontSize="6.2"
                letterSpacing="1.8"
                fontFamily="ui-monospace, monospace"
                transform="rotate(-90 16 134)"
              >
                CM · INFIRALS DESK
              </text>
            </svg>
          </div>

          <div
            className={`${styles.matProp} ${styles.ctaPropClipOne}`}
            data-mat-prop
            data-mat-base-rot="24"
            data-mat-lift="-8"
            data-mat-shift-x="-4"
            data-mat-rot="14"
            aria-hidden="true"
          >
            <svg viewBox="0 0 48 68" fill="none">
              <path
                d="M12 10V48C12 55 17 60 24 60C31 60 36 55 36 48V16C36 11 32 7 27 7C22 7 18 11 18 16V44C18 47 20.5 49 23.5 49C26.5 49 29 47 29 44V19"
                stroke="#eef2f4"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div
            className={`${styles.matProp} ${styles.ctaPropCompass}`}
            data-mat-prop
            data-mat-base-rot="14"
            data-mat-lift="-11"
            data-mat-shift-x="6"
            data-mat-rot="-8"
            aria-hidden="true"
          >
            <svg viewBox="0 0 118 190" fill="none">
              <defs>
                <linearGradient id="ctaSteel" x1="0" y1="0" x2="118" y2="190" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#e3e6ea" />
                  <stop offset="45%" stopColor="#b9c0c9" />
                  <stop offset="100%" stopColor="#828a94" />
                </linearGradient>
                <linearGradient id="ctaBrass" x1="44" y1="18" x2="74" y2="54" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#f0d188" />
                  <stop offset="55%" stopColor="#c99d4a" />
                  <stop offset="100%" stopColor="#8d6827" />
                </linearGradient>
              </defs>
              <rect x="53.5" y="4" width="11" height="22" rx="4" fill="url(#ctaBrass)" stroke="#684c1b" strokeWidth="1" />
              <line x1="56.5" y1="7" x2="56.5" y2="23" stroke="#76561f" strokeWidth="0.8" />
              <line x1="59" y1="7" x2="59" y2="23" stroke="#76561f" strokeWidth="0.8" />
              <line x1="61.5" y1="7" x2="61.5" y2="23" stroke="#76561f" strokeWidth="0.8" />
              <path d="M54 40L24 150L31 153L60 44Z" fill="url(#ctaSteel)" stroke="#5c636c" strokeWidth="1" strokeLinejoin="round" />
              <path d="M25.5 150L19 182L30 152Z" fill="#5e646d" />
              <path d="M64 40L94 148L86 151L58 44Z" fill="url(#ctaSteel)" stroke="#5c636c" strokeWidth="1" strokeLinejoin="round" />
              <rect x="81" y="138" width="14" height="17" rx="2.5" transform="rotate(-16 81 138)" fill="url(#ctaBrass)" stroke="#684c1b" strokeWidth="0.9" />
              <path d="M90 154L99 178L94 152Z" fill="#322d2a" />
              <path d="M38 106Q59 114 80 106" stroke="#7c848f" strokeWidth="3.2" strokeLinecap="round" />
              <rect x="55" y="102" width="8" height="11" rx="2" fill="url(#ctaBrass)" stroke="#684c1b" strokeWidth="0.8" />
              <circle cx="59" cy="37" r="14" fill="url(#ctaBrass)" stroke="#684c1b" strokeWidth="1.2" />
              <circle cx="59" cy="37" r="5.5" fill="#d7dce2" stroke="#5c636c" strokeWidth="1" />
            </svg>
          </div>

          <div
            className={`${styles.matProp} ${styles.ctaPropPencil}`}
            data-mat-prop
            data-mat-base-rot="34"
            data-mat-lift="-11"
            data-mat-shift-x="8"
            data-mat-rot="7"
            aria-hidden="true"
          >
            <svg viewBox="0 0 36 270" fill="none">
              <rect x="8" y="4" width="20" height="18" rx="6" fill="#ee8590" />
              <rect x="11" y="5" width="6" height="15" rx="3" fill="#f9b0b8" fillOpacity="0.6" />
              <rect x="22" y="5" width="5" height="15" rx="2" fill="#c75e6a" fillOpacity="0.45" />
              <rect x="8" y="19" width="20" height="16" fill="#cfd4da" stroke="#8b929b" strokeWidth="0.8" />
              <rect x="11" y="19" width="5" height="16" fill="#f3f5f8" fillOpacity="0.7" />
              <line x1="8" y1="24" x2="28" y2="24" stroke="#858c96" strokeWidth="1" />
              <line x1="8" y1="29" x2="28" y2="29" stroke="#858c96" strokeWidth="1" />
              <rect x="8" y="35" width="5.5" height="196" fill="#df9e12" />
              <rect x="13.5" y="35" width="9" height="196" fill="#fccd34" />
              <rect x="22.5" y="35" width="5.5" height="196" fill="#c9890b" />
              <line x1="13.5" y1="35" x2="13.5" y2="231" stroke="#ffe586" strokeOpacity="0.6" strokeWidth="0.8" />
              <line x1="22.5" y1="35" x2="22.5" y2="231" stroke="#996505" strokeOpacity="0.4" strokeWidth="0.8" />
              <text
                x="18"
                y="90"
                textAnchor="middle"
                fill="#7a5108"
                fillOpacity="0.58"
                fontSize="6.5"
                fontFamily="ui-monospace, monospace"
                transform="rotate(90 18 90)"
              >
                HB · xSKILL
              </text>
              <path d="M8 231L18 265L28 231Z" fill="#e9c89f" />
              <path d="M13.5 231L18 265L22.5 231Z" fill="#f3dab9" fillOpacity="0.6" />
              <path d="M22.5 231L18 265L28 231Z" fill="#c89e6e" fillOpacity="0.45" />
              <path d="M14.7 253.5L18 265L21.3 253.5Z" fill="#2c2827" />
            </svg>
          </div>

          <div
            className={`${styles.matProp} ${styles.ctaPropEraser}`}
            data-mat-prop
            data-mat-base-rot="-16"
            data-mat-lift="-10"
            data-mat-shift-x="-6"
            data-mat-rot="9"
            aria-hidden="true"
          >
            <svg viewBox="0 0 84 128" fill="none">
              <defs>
                <linearGradient id="ctaRubberBlock" x1="12" y1="6" x2="72" y2="48" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fffdf9" />
                  <stop offset="68%" stopColor="#f3ede1" />
                  <stop offset="100%" stopColor="#ded5c4" />
                </linearGradient>
                <linearGradient id="ctaEraserSleeve" x1="10" y1="42" x2="74" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#cda67d" />
                  <stop offset="55%" stopColor="#b98e62" />
                  <stop offset="100%" stopColor="#9c7249" />
                </linearGradient>
              </defs>
              <path
                d="M19 8C24 6.5 60 6.5 65 8C69 9.2 71 13 71 17V48H13V17C13 13 15 9.2 19 8Z"
                fill="url(#ctaRubberBlock)"
                stroke="#c5baa7"
                strokeWidth="1.1"
              />
              <path d="M20 11.5H63" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
              <rect x="13" y="42" width="58" height="6" fill="#6f573d" fillOpacity="0.16" />
              <path
                d="M11 44H30C33.5 48.2 50.5 48.2 54 44H73V116C73 119.3 70.3 122 67 122H17C13.7 122 11 119.3 11 116V44Z"
                fill="url(#ctaEraserSleeve)"
                stroke="#7d5936"
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              <rect x="11.6" y="55" width="60.8" height="8.5" fill="#faf4e8" />
              <rect x="11.6" y="63.5" width="60.8" height="4" fill="#c7663e" />
              <rect x="11.6" y="67.5" width="60.8" height="2" fill="#3a2c22" />
              <text
                x="42"
                y="99"
                textAnchor="middle"
                fill="#fdf8ee"
                fontSize="21"
                fontWeight="700"
                className={styles.eraserWordmark}
              >
                xSkill
              </text>
            </svg>
          </div>

          <div
            className={`${styles.matProp} ${styles.ctaPropCutter}`}
            data-mat-prop
            data-mat-base-rot="22"
            data-mat-lift="-9"
            data-mat-shift-x="7"
            data-mat-rot="-6"
            aria-hidden="true"
          >
            <svg viewBox="0 0 230 38" fill="none">
              <polygon points="4,10 36,10 36,28 16,28" fill="#d8e0e4" />
              <polygon points="4,10 36,10 36,16 10,16" fill="#f3f7f9" />
              <line x1="18" y1="10" x2="24" y2="28" stroke="#9aa7ae" strokeWidth="1.2" />
              <line x1="26" y1="10" x2="32" y2="28" stroke="#9aa7ae" strokeWidth="1.2" />
              <rect x="32" y="4" width="192" height="30" rx="6" fill="#f2b886" />
              <rect x="32" y="4" width="192" height="9" rx="4" fill="#fbd0a8" />
              <rect x="32" y="26" width="192" height="8" rx="4" fill="#da9863" />
              <rect x="46" y="15" width="144" height="8" rx="3" fill="#3a2c24" />
              <rect x="70" y="12" width="26" height="14" rx="3" fill="#231c18" />
              <line x1="76" y1="14.5" x2="76" y2="23.5" stroke="#5f5148" strokeWidth="1.5" />
              <line x1="83" y1="14.5" x2="83" y2="23.5" stroke="#5f5148" strokeWidth="1.5" />
              <line x1="90" y1="14.5" x2="90" y2="23.5" stroke="#5f5148" strokeWidth="1.5" />
            </svg>
          </div>

          {/* Clean Center Editorial CTA directly on the architectural green cutting mat (NO pets, NO numbers, Hero Start learning CTA!) */}
          <div className={styles.cuttingCtaCenter} data-launch-reveal>
            <h2 id="launch-cta-heading" className={styles.cuttingCtaTitle}>
              Your desk is open.{" "}
              <em className={styles.cuttingCtaItalic}>Start your next chapter.</em>
            </h2>
            <p className={styles.cuttingCtaSub}>
              Calm pages, honest mocks, and real past papers. Pick any shelf and study at your own rhythm.
            </p>

            <div className={styles.cuttingCtaActions}>
              <DrawUnderlineLink
                className={styles.cuttingHeroAction}
                href={xSkillUrl}
                target="_blank"
                rel="noopener noreferrer"
                label="Start learning"
                leading={(
                  <Image
                    className={styles.heroActionMark}
                    src={`${assetPath}/xskill-mark.webp`}
                    alt=""
                    width={48}
                    height={27}
                  />
                )}
                trailing={<ClientDualArrow size={15} />}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StoryEndingSections() {
  const [selectedSpread1, setSelectedSpread1] = useState(0);
  const [selectedSpread2, setSelectedSpread2] = useState(0);
  const [mobileSpread, setMobileSpread] = useState(0);

  const activeQ1 = SPREAD_1_ITEMS[selectedSpread1] ?? SPREAD_1_ITEMS[0];
  const activeQ2 = SPREAD_2_ITEMS[selectedSpread2] ?? SPREAD_2_ITEMS[0];

  const mobileItems = mobileSpread === 0 ? SPREAD_1_ITEMS : SPREAD_2_ITEMS;
  const mobileSelected = mobileSpread === 0 ? selectedSpread1 : selectedSpread2;
  const setMobileSelected = mobileSpread === 0 ? setSelectedSpread1 : setSelectedSpread2;

  return (
    <>
      {/* Section 05: Superr-inspired Radial Hand-Drawn Ink Doodle Canvas */}
      <section id="study-craft" className={styles.doodleSection} aria-labelledby="study-craft-heading">
        <div className={styles.frame}>
          <div className={styles.doodleStage} data-launch-reveal>
            <div className={styles.doodleCenter}>
              <span className={styles.doodleHandCallout}>
                so much craft
                <svg className={styles.doodleCurvedTick} viewBox="0 0 28 22" fill="none" aria-hidden="true">
                  <path d="M5 4C12 6 17 11 19 18M19 18L13 15M19 18L23 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h2 id="study-craft-heading" className={styles.doodleHeadline}>
                Small details built for{" "}
                <em className={styles.editorialItalicAccent}>long study sessions.</em>
              </h2>
              <p className={styles.doodleSub}>
                Every screen on xSkill is built like real stationery, down to the paper grain and keyboard shortcuts.
              </p>
            </div>

            <div className={styles.doodleField}>
              {CRAFT_DOODLES.map(item => (
                <div key={item.id} className={`${styles.doodleItem} ${item.posClass}`}>
                  <span className={styles.doodleGlyph}>{item.svg}</span>
                  <span className={styles.doodleCaption}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 06: Original INFIRALS Kraft Clipboard + Non-Fading CSS Grid Locked-Release Sticky Stack */}
      <section id="no-list" className={styles.trustBand} aria-labelledby="no-list-heading">
        <div className={styles.frame}>
          <div className={styles.trustIntro} data-launch-heading>
            <h2 id="no-list-heading" className={styles.perkDisplayTitle}>
              What stays out of your way,{" "}
              <em className={styles.editorialItalicAccent}>stacked right on the desk.</em>
            </h2>
          </div>

          <div className={styles.trustStackLayout}>
            {/* Left: Original INFIRALS Kraft Clipboard Dot-Grid Pledge Card (All Handwritten + Red Ink Cut Lines!) */}
            <div className={styles.noListStickyCol}>
              <div className={styles.xskillClipboardSticky}>
                <div className={styles.xskillClipboardBoard}>
                  <span className={styles.clipboardBrassClip} aria-hidden="true">
                    <span className={styles.clipboardClipRing} />
                    <span className={styles.clipboardClipJaw} />
                  </span>
                  <div className={styles.clipboardDotSheet}>
                    <div className={styles.clipboardHeaderRow}>
                      <span className={styles.clipboardHeading}>The xSkill no-list</span>
                      <span className={styles.clipboardStamp}>0 catches</span>
                    </div>
                    <ul className={styles.clipboardList}>
                      {NO_LIST_ITEMS.map((item, idx) => (
                        <li key={item}>
                          <span className={styles.clipboardBadge} aria-hidden="true">
                            0{idx + 1}.
                          </span>
                          <span className={styles.clipboardTextWrap}>
                            <span className={styles.clipboardText}>{item}</span>
                            <svg
                              className={styles.clipboardRedCut}
                              viewBox="0 0 220 18"
                              preserveAspectRatio="none"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d={RED_CUT_STROKES[idx % RED_CUT_STROKES.length]}
                                stroke="#dc2626"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                              />
                            </svg>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className={styles.clipboardFootNote}>
                      Every public shelf stays open by default.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Already-Visible CSS Grid Native Sticky Stack (Zero Fade, Exact +52px Ledges, Zero-Collapse Release!) */}
            <div className={styles.stickyStackColumn}>
              {DESK_STICKY_NOTES.map((note, idx) => (
                <div
                  key={note.id}
                  className={styles.stickyStackSlot}
                  data-sticky-stack-card={idx}
                  style={{
                    zIndex: idx + 1,
                    ["--stack-index" as string]: idx,
                    gridRow: `${idx + 1} / ${DESK_STICKY_NOTES.length + 1}`,
                  }}
                >
                  <article className={styles.deskStickyStackCard} data-tone={note.tone}>
                    <span className={styles.deskStickyTape} aria-hidden="true" />
                    <div className={styles.deskStickyTopRow}>
                      <span className={styles.deskStickyTag}>{note.tag}</span>
                      <span className={styles.deskStickyNum}>{note.num} / 04</span>
                    </div>
                    <h3 className={styles.deskStickyTitle}>{note.title}</h3>
                    <p className={styles.deskStickyBody}>{note.body}</p>
                    <span className={styles.deskStickyFoot}>{note.foot}</span>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 07: Open Hero-Style Spiral Notebook FAQ (Fixed Height, Zero-Glitch Scroll-Driven 3D Page Turn!) */}
      <section id="faq" className={styles.faqSection} aria-labelledby="faq-heading" data-faq-section>
        <div className={styles.faqNotebookContainer}>
          <div className={styles.faqHead} data-launch-heading>
            <h2 id="faq-heading" className={styles.perkDisplayTitle}>
              Questions you{" "}
              <em className={styles.editorialItalicAccent}>might have.</em>
            </h2>
            <p className={styles.faqHandSub}>
              Click any bold question on the left page, or keep scrolling to turn onto page two.
            </p>
          </div>

          {/* Desktop Open 3D Physical Spread (Both Spreads Pre-Mounted — Zero Flicker, Exact Hero Turn Physics!) */}
          <div className={styles.faqBookStage} data-faq-stage>
            <div className={styles.faqBookShadow} aria-hidden="true" />
            <div className={styles.faqBookCover}>
              <span className={styles.kraftGrain} aria-hidden="true" />
              <span className={styles.faqBookRibbon} aria-hidden="true" />

              {/* Center 14 Antique Brass Twin-Wire Spiral Rings */}
              <div className={styles.faqSpiralSpine} aria-hidden="true">
                {Array.from({ length: FAQ_SPIRAL_COUNT }).map((_, i) => (
                  <span key={i} className={styles.faqSpiralPair}>
                    <span className={styles.spiralWire} />
                    <span className={styles.spiralWire} />
                  </span>
                ))}
              </div>

              {/* BASE LEFT PAGE (Spread 1 Questions 01-03) */}
              <div className={`${styles.faqRuledPage} ${styles.faqPageLeft}`} data-faq-spread1-left>
                <div className={styles.faqPageHolesRight} aria-hidden="true">
                  {Array.from({ length: FAQ_SPIRAL_COUNT }).map((_, i) => (
                    <span key={i} className={styles.punchedHole} />
                  ))}
                </div>

                <DiaryPageHeader heading="Common questions" entryNo="01" />

                <div className={styles.faqRuledBody}>
                  <div className={styles.faqQuestionList} role="tablist" aria-label="Questions 1 to 3">
                    {SPREAD_1_ITEMS.map((item, idx) => {
                      const isSelected = idx === selectedSpread1;
                      return (
                        <button
                          key={item.num}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          className={styles.faqQuestionBtn}
                          data-selected={isSelected ? "true" : "false"}
                          onClick={() => setSelectedSpread1(idx)}
                        >
                          <span className={styles.faqQuestionNum}>{item.num}.</span>
                          <span className={`${styles.handLine} ${styles.handQuestion} ${styles.faqHandQuestionText}`}>
                            {item.qLead}
                            {isSelected ? (
                              <HandHighlight tone="yellow">
                                <span className={styles.inkOrange}>{item.qAccent}</span>
                              </HandHighlight>
                            ) : (
                              <span className={styles.inkOrange}>{item.qAccent}</span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={styles.pageFooter}>
                  <span className={styles.faqLeftHint}>Tap a question to read</span>
                  <span className={styles.pageFolio}>Page 01/04</span>
                </div>
              </div>

              {/* BASE RIGHT PAGE (Spread 2 Answer 04-06 revealed smoothly as leaf flips 180deg!) */}
              <div className={`${styles.faqRuledPage} ${styles.faqPageRight}`} data-faq-spread2-right>
                <div className={styles.faqPageHolesLeft} aria-hidden="true">
                  {Array.from({ length: FAQ_SPIRAL_COUNT }).map((_, i) => (
                    <span key={i} className={styles.punchedHole} />
                  ))}
                </div>
                <span className={styles.pageTurnShadow} data-faq-page2-shadow aria-hidden="true" />

                <DiaryPageHeader heading="Straight answer" entryNo={activeQ2.num} />

                <div className={styles.faqRuledBody}>
                  <div className={styles.faqAnswerContent}>
                    <h3 className={`${styles.handLine} ${styles.handQuestion} ${styles.faqAnswerHandTitle}`}>
                      {activeQ2.qLead}
                      <span className={styles.inkOrange}>{activeQ2.qAccent}</span>
                    </h3>
                    <div className={styles.faqAnswerLines}>{activeQ2.renderAnswer()}</div>
                  </div>
                </div>

                <Image
                  src={`${assetPath}/notebook-miso.webp`}
                  alt=""
                  width={120}
                  height={120}
                  className={styles.faqCornerPet}
                  aria-hidden="true"
                />

                <div className={styles.pageFooter}>
                  <button
                    type="button"
                    className={styles.pageTurnControl}
                    data-faq-jump="spread1"
                  >
                    <span aria-hidden="true">←</span> Previous page
                  </button>
                  <span className={styles.pageFolio}>Page 04/04</span>
                </div>
              </div>

              {/* REAL PHYSICAL 3D TURNING LEAF (Front = Spread 1 Answer 01-03 | Verso = Spread 2 Questions 04-06!) */}
              <div className={styles.faqPhysicalLeaf} data-faq-leaf>
                {/* FRONT FACE: Spread 1 Answer Sheet */}
                <div className={`${styles.faqRuledPage} ${styles.faqLeafFrontFace}`}>
                  <div className={styles.faqPageHolesLeft} aria-hidden="true">
                    {Array.from({ length: FAQ_SPIRAL_COUNT }).map((_, i) => (
                      <span key={i} className={styles.punchedHole} />
                    ))}
                  </div>
                  <span className={styles.pageCurlSheen} data-faq-curl-sheen aria-hidden="true" />

                  <DiaryPageHeader heading="Straight answer" entryNo={activeQ1.num} />

                  <div className={styles.faqRuledBody}>
                    <div className={styles.faqAnswerContent}>
                      <h3 className={`${styles.handLine} ${styles.handQuestion} ${styles.faqAnswerHandTitle}`}>
                        {activeQ1.qLead}
                        <span className={styles.inkOrange}>{activeQ1.qAccent}</span>
                      </h3>
                      <div className={styles.faqAnswerLines}>{activeQ1.renderAnswer()}</div>
                    </div>
                  </div>

                  <Image
                    src={`${assetPath}/notebook-pip.webp`}
                    alt=""
                    width={120}
                    height={120}
                    className={styles.faqCornerPet}
                    aria-hidden="true"
                  />

                  <div className={styles.pageFooter}>
                    <button
                      type="button"
                      className={styles.pageTurnControl}
                      data-faq-jump="spread2"
                    >
                      Scroll or tap to turn <span aria-hidden="true">→</span>
                    </button>
                    <span className={styles.pageFolio}>Page 02/04</span>
                  </div>
                </div>

                {/* VERSO (BACK) FACE: Spread 2 Questions 04-06 landing cleanly on Left! */}
                <div className={`${styles.faqRuledPage} ${styles.faqLeafVersoFace}`}>
                  <div className={styles.faqPageHolesRight} aria-hidden="true">
                    {Array.from({ length: FAQ_SPIRAL_COUNT }).map((_, i) => (
                      <span key={i} className={styles.punchedHole} />
                    ))}
                  </div>

                  <DiaryPageHeader heading="More desk notes" entryNo="03" />

                  <div className={styles.faqRuledBody}>
                    <div className={styles.faqQuestionList} role="tablist" aria-label="Questions 4 to 6">
                      {SPREAD_2_ITEMS.map((item, idx) => {
                        const isSelected = idx === selectedSpread2;
                        return (
                          <button
                            key={item.num}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            className={styles.faqQuestionBtn}
                            data-selected={isSelected ? "true" : "false"}
                            onClick={() => setSelectedSpread2(idx)}
                          >
                            <span className={styles.faqQuestionNum}>{item.num}.</span>
                            <span className={`${styles.handLine} ${styles.handQuestion} ${styles.faqHandQuestionText}`}>
                              {item.qLead}
                              {isSelected ? (
                                <HandHighlight tone="yellow">
                                  <span className={styles.inkOrange}>{item.qAccent}</span>
                                </HandHighlight>
                              ) : (
                                <span className={styles.inkOrange}>{item.qAccent}</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.pageFooter}>
                    <button
                      type="button"
                      className={styles.pageTurnControl}
                      data-faq-jump="spread1"
                    >
                      <span aria-hidden="true">←</span> Previous page
                    </button>
                    <span className={styles.pageFolio}>Page 03/04</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Single-Page Spiral Notebook Stack (Zero horizontal overflow, crisp inline answers) */}
          <div className={styles.faqMobileBook}>
            <div className={styles.faqMobileCover}>
              <div className={styles.faqMobilePage}>
                <DiaryPageHeader
                  heading={mobileSpread === 0 ? "Common questions" : "More desk notes"}
                  entryNo={mobileSpread === 0 ? "01" : "03"}
                />
                <div className={styles.faqRuledBody}>
                  <div className={styles.faqQuestionList}>
                    {mobileItems.map((item, idx) => {
                      const isSelected = idx === mobileSelected;
                      return (
                        <div key={item.num} className={styles.faqQuestionSlot}>
                          <button
                            type="button"
                            className={styles.faqQuestionBtn}
                            aria-expanded={isSelected}
                            onClick={() => setMobileSelected(idx)}
                          >
                            <span className={styles.faqQuestionNum}>{item.num}.</span>
                            <span className={`${styles.handLine} ${styles.handQuestion} ${styles.faqHandQuestionText}`}>
                              {item.qLead}
                              {isSelected ? (
                                <HandHighlight tone="yellow">
                                  <span className={styles.inkOrange}>{item.qAccent}</span>
                                </HandHighlight>
                              ) : (
                                <span className={styles.inkOrange}>{item.qAccent}</span>
                              )}
                            </span>
                          </button>
                          {isSelected ? (
                            <div className={styles.faqMobileInlineAnswer}>{item.renderAnswer()}</div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className={styles.pageFooter}>
                  <button
                    type="button"
                    className={styles.pageTurnControl}
                    onClick={() => setMobileSpread(mobileSpread === 0 ? 1 : 0)}
                  >
                    {mobileSpread === 0 ? (
                      <>Turn page <span aria-hidden="true">→</span></>
                    ) : (
                      <><span aria-hidden="true">←</span> Previous page</>
                    )}
                  </button>
                  <span className={styles.pageFolio}>Page {mobileSpread === 0 ? "01" : "02"}/02</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 08: Full-Width ~50vh Interactive Walnut Table + Green Cutting-Mat Desk CTA */}
      <CuttingMatDeskCta />

      {/* Section 09: Calm Warm Paper Closing Editorial Quote (Clean Breath Before Redesigned Footer) */}
      <section id="closing-note" className={styles.closingQuoteBand} aria-label="Closing study note">
        <div className={styles.closingQuoteInner} data-launch-reveal>
          <span className={styles.closingEyebrowHand}>before you head out</span>
          <blockquote className={styles.closingQuoteText}>
            Good study tools should feel quiet enough to think, and honest enough to{" "}
            <em className={styles.closingQuoteAccent}>
              trust every day.
              <svg className={styles.closingInkSvg} viewBox="0 0 240 16" fill="none" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 11.5C64 5 162 4.5 236 10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </em>
          </blockquote>
          <p className={styles.closingSignoffHand}>
            Open education by INFIRALS, built for every student.
          </p>
        </div>
      </section>
    </>
  );
}
