"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  BooksIcon,
  FileTextIcon,
  ListChecksIcon,
} from "@phosphor-icons/react";
import { DrawUnderlineLink } from "@/components/ui/draw-random-underline";
import { useMotionPreference } from "@/lib/motion-preference";
import { assetPath, studyUrls, xSkillFacts } from "./study-links";
import styles from "./launch.module.css";

type PillarId = "notes" | "practice" | "pyq" | "books";

interface MetricSpec {
  target: number;
  startFrom: number;
  suffix?: string;
  useGrouping?: boolean;
  label: string;
}

interface PillarSpec {
  id: PillarId;
  tabLabel: string;
  description: string;
  exploreLabel: string;
  href: string;
  videoSlug: string;
  petSrc: string;
  petAlt: string;
  proofBrand: string;
  metrics: [MetricSpec, MetricSpec];
  proofNote: string;
}

const PILLARS: readonly PillarSpec[] = [
  {
    id: "notes",
    tabLabel: "Notes",
    description:
      "Read clear chapter guides across 22 school and computer science subjects, with Hinglish intuition tips, copyable code, verified outputs, and PDF export.",
    exploreLabel: "Explore notes",
    href: studyUrls.notes,
    videoSlug: "pillar-notes",
    petSrc: `${assetPath}/pillar-standing-notes.webp`,
    petAlt: "Ink standing with a study notebook",
    proofBrand: "xSkill Notes",
    metrics: [
      { target: xSkillFacts.notesCount, startFrom: 680, label: "Open chapters" },
      { target: xSkillFacts.subjectsCount, startFrom: 0, label: "Subjects live" },
    ],
    proofNote: "Day & Night paper themes across CBSE Classes 8–12 and 6 coding tracks.",
  },
  {
    id: "practice",
    tabLabel: "Practice",
    description:
      "Take timed OMR mocks with a live question palette, countdown timer, and optional +4 / -1 negative marking, then check instant server-graded breakdowns.",
    exploreLabel: "Explore practice",
    href: studyUrls.practice,
    videoSlug: "pillar-practice",
    petSrc: `${assetPath}/pillar-standing-practice.webp`,
    petAlt: "Scout standing with a graded quiz sheet",
    proofBrand: "Practice Arena",
    metrics: [
      { target: xSkillFacts.quizzesCount, startFrom: 440, label: "Practice quizzes" },
      {
        target: xSkillFacts.gradedQuestionsCount,
        startFrom: 2150,
        useGrouping: true,
        label: "Graded questions",
      },
    ],
    proofNote: "10 full OMR mocks and 22 subject decks with instant server-side grading.",
  },
  {
    id: "pyq",
    tabLabel: "PYQs",
    description:
      "Open official CBSE, JEE Main, NCERT Exemplar, and GATE papers right in your browser. Read each question paper and official marking scheme side by side.",
    exploreLabel: "Explore PYQs",
    href: studyUrls.papers,
    videoSlug: "pillar-pyq",
    petSrc: `${assetPath}/pillar-standing-pyq.webp`,
    petAlt: "Miso standing with official past papers",
    proofBrand: "Official PYQs",
    metrics: [
      { target: xSkillFacts.officialPapersCount, startFrom: 32, label: "Official papers" },
      { target: xSkillFacts.markingKeysCount, startFrom: 28, label: "Marking keys" },
    ],
    proofNote: "Verified CBSE, JEE Main, NCERT, and GATE papers paired with official keys.",
  },
  {
    id: "books",
    tabLabel: "Books",
    description:
      "Browse 41 picked textbooks and coding classics on wooden shelves. Switch between minimal and official covers, open free official PDFs, or visit our 3D library.",
    exploreLabel: "Explore books",
    href: studyUrls.books,
    videoSlug: "pillar-books",
    petSrc: `${assetPath}/pillar-standing-books.webp`,
    petAlt: "Pip standing with curated textbooks",
    proofBrand: "Curated Books",
    metrics: [
      { target: xSkillFacts.booksCount, startFrom: 5, label: "Curated books" },
      { target: xSkillFacts.freeBooksCount, startFrom: 0, label: "Free official PDFs" },
    ],
    proofNote: "Direct NCERT and coding classics, paired with our walkable 3D reading room.",
  },
] as const;

const PILLAR_ICONS: Record<PillarId, typeof BookOpenIcon> = {
  notes: BookOpenIcon,
  practice: ListChecksIcon,
  pyq: FileTextIcon,
  books: BooksIcon,
};

function formatStat(value: number, useGrouping?: boolean, suffix = "") {
  const num = useGrouping ? Math.round(value).toLocaleString("en-US") : String(Math.round(value));
  return `${num}${suffix}`;
}

/** Client DualArrow reusing the exact Hero "Start learning" diagonal arrow glide */
function ClientDualArrow({ size = 15 }: { size?: number }) {
  return (
    <span className={styles.dualArrow} aria-hidden="true">
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowPrimary} />
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowClone} />
    </span>
  );
}

/** GSAP-driven zero-rerender tabular counter: plays on scroll-in, tab activation, AND refreshes cleanly on hover */
function AnimatedCountValue({
  target,
  startFrom,
  suffix = "",
  useGrouping = false,
  active = true,
  observeSelf = false,
  triggerRef,
  className,
}: {
  target: number;
  startFrom: number;
  suffix?: string;
  useGrouping?: boolean;
  active?: boolean;
  observeSelf?: boolean;
  triggerRef?: React.MutableRefObject<((duration?: number) => void) | null>;
  className?: string;
}) {
  const motionEnabled = useMotionPreference();
  const hostRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef<HTMLSpanElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const hasObservedRef = useRef(false);

  const finalFormatted = formatStat(target, useGrouping, suffix);

  const runCount = useCallback(
    (duration = 0.9) => {
      const liveEl = liveRef.current;
      const hostEl = hostRef.current;
      tweenRef.current?.kill();

      if (!liveEl || !hostEl) return;
      if (!motionEnabled) {
        liveEl.textContent = finalFormatted;
        hostEl.dataset.counting = "false";
        return;
      }

      const proxy = { value: startFrom };
      liveEl.textContent = formatStat(startFrom, useGrouping, suffix);
      hostEl.dataset.counting = "true";

      tweenRef.current = gsap.to(proxy, {
        value: target,
        duration,
        ease: "power3.out",
        onUpdate: () => {
          liveEl.textContent = formatStat(proxy.value, useGrouping, suffix);
        },
        onComplete: () => {
          liveEl.textContent = finalFormatted;
          hostEl.dataset.counting = "false";
        },
      });
    },
    [finalFormatted, motionEnabled, startFrom, suffix, target, useGrouping],
  );

  // Expose imperative trigger so parent Card 2 metric containers can replay on hover with zero re-renders
  useEffect(() => {
    if (!triggerRef) return;
    triggerRef.current = runCount;
    return () => {
      triggerRef.current = null;
    };
  }, [runCount, triggerRef]);

  // Trigger once on viewport entry when self-observed (e.g. headline 955+)
  useEffect(() => {
    if (!observeSelf) return;
    const node = hostRef.current;
    const liveEl = liveRef.current;
    if (!node || !liveEl) return;

    if (!motionEnabled) {
      liveEl.textContent = finalFormatted;
      node.dataset.counting = "false";
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (!entries[0]?.isIntersecting || hasObservedRef.current) return;
        hasObservedRef.current = true;
        runCount(1.08);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      tweenRef.current?.kill();
    };
  }, [finalFormatted, motionEnabled, observeSelf, runCount]);

  // Trigger cleanly when tab activates or section enters view (Card 2 metrics)
  useEffect(() => {
    if (observeSelf) return;
    const hostEl = hostRef.current;
    const liveEl = liveRef.current;
    if (!active) {
      tweenRef.current?.kill();
      if (hostEl) hostEl.dataset.counting = "false";
      return;
    }
    runCount(0.84);
    return () => {
      tweenRef.current?.kill();
      if (liveEl) liveEl.textContent = finalFormatted;
      if (hostEl) hostEl.dataset.counting = "false";
    };
  }, [active, finalFormatted, observeSelf, runCount]);

  useEffect(() => {
    return () => {
      tweenRef.current?.kill();
    };
  }, []);

  return (
    <span
      ref={hostRef}
      className={`${styles.perkCountGrid} ${observeSelf ? styles.perkHoverCounter : ""} ${className ?? ""}`}
      data-counting="false"
      onMouseEnter={observeSelf ? () => runCount(0.84) : undefined}
      onFocus={observeSelf ? () => runCount(0.84) : undefined}
      tabIndex={observeSelf ? 0 : undefined}
    >
      <span className={styles.perkCountSizer} aria-hidden="true">
        {finalFormatted}
      </span>
      <span ref={liveRef} className={styles.perkCountLive}>
        {finalFormatted}
      </span>
    </span>
  );
}

/** Individual Card 2 KPI metric that animates on scroll-in, tab switch, and replays cleanly on hover */
function InteractiveMetricCard({
  metric,
  isActive,
  sectionVisible,
}: {
  metric: MetricSpec;
  isActive: boolean;
  sectionVisible: boolean;
}) {
  const replayRef = useRef<((duration?: number) => void) | null>(null);

  return (
    <div
      className={styles.perkProofMetric}
      onMouseEnter={() => {
        if (isActive) replayRef.current?.(0.76);
      }}
    >
      <AnimatedCountValue
        target={metric.target}
        startFrom={metric.startFrom}
        suffix={metric.suffix}
        useGrouping={metric.useGrouping}
        active={isActive && sectionVisible}
        triggerRef={replayRef}
        className={styles.perkMetricVal}
      />
      <span className={styles.perkMetricLbl}>{metric.label}</span>
    </div>
  );
}

export function PillarShowcaseSection() {
  const [activeId, setActiveId] = useState<PillarId>("notes");
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const [inView, setInView] = useState(false);
  const [stageRevealed, setStageRevealed] = useState(true);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 8,
    width: 72,
    ready: false,
  });

  const sectionRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<PillarId, HTMLButtonElement | null>>>({});
  const videoRefs = useRef<Partial<Record<PillarId, HTMLVideoElement | null>>>({});
  const frameRefs = useRef<Partial<Record<PillarId, HTMLDivElement | null>>>({});
  const copyRefs = useRef<Partial<Record<PillarId, HTMLDivElement | null>>>({});
  const petRefs = useRef<Partial<Record<PillarId, HTMLDivElement | null>>>({});
  const prevActiveRef = useRef<PillarId | null>(null);
  const loopExitedRef = useRef<Partial<Record<PillarId, boolean>>>({});
  const motionEnabled = useMotionPreference();

  const isShowcaseLive = inView && stageRevealed;

  // Sync live video theme seamlessly with the INFIRALS site Light / Dark toggle
  useEffect(() => {
    const syncTheme = () => {
      setThemeMode(document.documentElement.dataset.siteTheme === "dark" ? "dark" : "light");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-site-theme"],
    });
    return () => observer.disconnect();
  }, []);

  // Measure sliding active pill (exact Perk .tabs-switch-pill glide)
  useLayoutEffect(() => {
    const updatePill = () => {
      const btn = tabRefs.current[activeId];
      if (!btn) return;
      setPillStyle({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    updatePill();
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [activeId]);

  // Sync card activation with both viewport visibility AND parent Quote-to-Showcase reveal state
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      entries => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.12 },
    );
    observer.observe(node);

    const quoteScene = node.closest<HTMLElement>("[data-notebook-quote-scene]");
    if (!quoteScene) {
      return () => observer.disconnect();
    }

    const syncReveal = () => {
      const isMotionControlled = quoteScene.hasAttribute("data-quote-motion");
      setStageRevealed(!isMotionControlled || quoteScene.dataset.pillarsRevealed === "true");
    };

    syncReveal();
    const mutationObserver = new MutationObserver(syncReveal);
    mutationObserver.observe(quoteScene, {
      attributes: true,
      attributeFilter: ["data-quote-motion", "data-pillars-revealed"],
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  // Perk-grade GSAP IN & OUT choreography for video frame, left copy, and Card 2 pet sticker on tab switches
  useEffect(() => {
    const prevId = prevActiveRef.current;
    prevActiveRef.current = activeId;

    const incomingFrame = frameRefs.current[activeId];
    const incomingCopy = copyRefs.current[activeId];
    const incomingPet = petRefs.current[activeId];
    const incomingVideo = videoRefs.current[activeId];

    if (!motionEnabled) {
      for (const pillar of PILLARS) {
        const frame = frameRefs.current[pillar.id];
        const copy = copyRefs.current[pillar.id];
        const pet = petRefs.current[pillar.id];
        if (frame) gsap.set(frame, { clearProps: "transform,opacity,visibility" });
        if (copy) gsap.set(copy, { clearProps: "transform,opacity,visibility" });
        if (pet) gsap.set(pet, { clearProps: "transform,opacity,visibility" });
      }
      return;
    }

    // Initial mount stays fully visible (never leaves mobile or slow loads blank)
    if (!prevId || prevId === activeId) {
      return;
    }

    const ctx = gsap.context(() => {
      // Animate outgoing video & copy smoothly OUT
      const outgoingFrame = frameRefs.current[prevId];
      const outgoingCopy = copyRefs.current[prevId];
      if (outgoingFrame) {
        gsap.killTweensOf(outgoingFrame);
        gsap.to(outgoingFrame, {
          y: 24,
          scale: 0.965,
          autoAlpha: 0,
          duration: 0.28,
          ease: "power2.in",
        });
      }
      if (outgoingCopy) {
        gsap.killTweensOf(outgoingCopy);
        gsap.to(outgoingCopy, {
          y: -8,
          autoAlpha: 0,
          duration: 0.2,
          ease: "power2.in",
        });
      }

      // Reset incoming video cleanly to frame 0 on tab switch
      if (incomingVideo) {
        try {
          incomingVideo.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
        loopExitedRef.current[activeId] = false;
      }

      // Animate incoming video window smoothly IN from bottom-right
      if (incomingFrame) {
        gsap.killTweensOf(incomingFrame);
        gsap.fromTo(
          incomingFrame,
          { y: 32, scale: 0.96, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.48,
            delay: 0.06,
            ease: "power3.out",
          },
        );
      }

      // Subtle rising entrance for left minimal paragraph + Hero CTA
      if (incomingCopy) {
        gsap.killTweensOf(incomingCopy);
        gsap.fromTo(
          incomingCopy,
          { y: 10, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.34,
            delay: 0.05,
            ease: "power2.out",
          },
        );
      }

      // Playful die-cut pet spring pop standing on Card 1's top-left edge
      if (incomingPet) {
        gsap.killTweensOf(incomingPet);
        gsap.fromTo(
          incomingPet,
          { y: 12, scale: 0.84, rotate: -6 },
          {
            y: 0,
            scale: 1,
            rotate: 0,
            duration: 0.42,
            delay: 0.04,
            ease: "back.out(1.85)",
          },
        );
      }
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [activeId, motionEnabled]);

  // Play / pause videos + attach seamless loop-end OUT and loop-start IN motion envelope
  useEffect(() => {
    for (const pillar of PILLARS) {
      const video = videoRefs.current[pillar.id];
      if (!video) continue;
      if (pillar.id === activeId && isShowcaseLive && motionEnabled) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    const activeVideo = videoRefs.current[activeId];
    const activeFrame = frameRefs.current[activeId];
    const loopMap = loopExitedRef.current;
    if (!activeVideo || !activeFrame || !motionEnabled || !isShowcaseLive) return;

    const handleTimeUpdate = () => {
      const duration = activeVideo.duration;
      if (!Number.isFinite(duration) || duration < 1.6) return;
      const remaining = duration - activeVideo.currentTime;

      // Ease video frame smoothly OUT right before the loop ends (zero hard cut)
      if (remaining <= 0.46 && !loopMap[activeId]) {
        loopMap[activeId] = true;
        gsap.killTweensOf(activeFrame);
        gsap.to(activeFrame, {
          y: 22,
          scale: 0.968,
          autoAlpha: 0,
          duration: 0.4,
          ease: "power2.in",
        });
      }

      // Glide video frame smoothly back IN as the next loop starts cleanly at 0:00
      if (activeVideo.currentTime < 0.4 && loopMap[activeId]) {
        loopMap[activeId] = false;
        gsap.killTweensOf(activeFrame);
        gsap.fromTo(
          activeFrame,
          { y: 30, scale: 0.96, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.52,
            ease: "power3.out",
          },
        );
      }
    };

    activeVideo.addEventListener("timeupdate", handleTimeUpdate);
    return () => {
      activeVideo.removeEventListener("timeupdate", handleTimeUpdate);
      loopMap[activeId] = false;
    };
  }, [activeId, isShowcaseLive, motionEnabled, themeMode]);

  return (
    <div ref={sectionRef} className={styles.perkContainer}>
      {/* Unique xSkill Showcase: Standing Pet perched on Card 1 top rim + shifted stationery tabs + bottom-right paragraph */}
      <div className={styles.perkShowcaseStack}>
        {/* CARD 1 WRAPPER (overflow: visible so the active pet stands proudly on top of Card 1's rim) */}
        <div className={styles.perkCardOneWrap} data-perk-card="1">
          {/* Tall Standing Front-Facing Pet Rising from Card 1 Bottom All the Way Past Its Top Rim! */}
          <div className={styles.perkStandingPetStage} aria-hidden="true">
            {PILLARS.map(pillar => {
              const isActive = pillar.id === activeId;
              return (
                <div
                  key={pillar.id}
                  ref={el => {
                    petRefs.current[pillar.id] = el;
                  }}
                  className={styles.perkStandingPet}
                  data-active={isActive ? "true" : "false"}
                >
                  <Image
                    src={pillar.petSrc}
                    alt={pillar.petAlt}
                    width={280}
                    height={380}
                    className={styles.perkStandingPetImg}
                  />
                </div>
              );
            })}
          </div>

          <div className={styles.perkCardOne}>
            <div className={styles.perkTabRail} role="tablist" aria-label="xSkill study pillars">
              <span
                className={styles.perkSlidingPill}
                aria-hidden="true"
                style={{
                  transform: `translateX(${pillStyle.left}px)`,
                  width: `${pillStyle.width}px`,
                  opacity: pillStyle.ready ? 1 : 0,
                }}
              >
                <svg className={styles.perkTabBrushSvg} viewBox="0 0 120 14" preserveAspectRatio="none" fill="none">
                  <path d="M3 10.5C34 5.5 84 4.8 117 9.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                </svg>
              </span>
              {PILLARS.map(pillar => {
                const isSelected = pillar.id === activeId;
                return (
                  <button
                    key={pillar.id}
                    ref={el => {
                      tabRefs.current[pillar.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`perk-tab-${pillar.id}`}
                    aria-selected={isSelected}
                    aria-controls={`perk-panel-${pillar.id}`}
                    className={styles.perkTabBtn}
                    onClick={() => setActiveId(pillar.id)}
                  >
                    {pillar.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className={styles.perkPanelGrid}>
              {PILLARS.map(pillar => {
                const isActive = pillar.id === activeId;
                const videoSrc = `${assetPath}/demos/${pillar.videoSlug}-${themeMode}.mp4`;
                const Icon = PILLAR_ICONS[pillar.id];
                return (
                  <div
                    key={pillar.id}
                    id={`perk-panel-${pillar.id}`}
                    role="tabpanel"
                    aria-labelledby={`perk-tab-${pillar.id}`}
                    aria-hidden={!isActive}
                    className={styles.perkPanel}
                    data-active={isActive ? "true" : "false"}
                  >
                    <div
                      ref={el => {
                        copyRefs.current[pillar.id] = el;
                      }}
                      className={styles.perkPanelLeft}
                    >
                      <div className={styles.perkPanelLeadStack}>
                        <strong className={styles.perkPanelBrandTitle}>{pillar.proofBrand}</strong>
                        <p className={styles.perkPanelShortNote}>{pillar.proofNote}</p>
                      </div>
                      <DrawUnderlineLink
                        className={styles.perkHeroAction}
                        href={pillar.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        label={pillar.exploreLabel}
                        tabIndex={isActive ? 0 : -1}
                        leading={(
                          <span className={styles.perkActionIcon} aria-hidden="true">
                            <Icon size={18} weight="duotone" />
                          </span>
                        )}
                        trailing={<ClientDualArrow size={15} />}
                      />
                    </div>

                    <div className={styles.perkPanelRight}>
                      <div
                        ref={el => {
                          frameRefs.current[pillar.id] = el;
                        }}
                        className={styles.perkVideoFrame}
                      >
                        <video
                          key={videoSrc}
                          ref={el => {
                            videoRefs.current[pillar.id] = el;
                          }}
                          className={styles.perkDemoVideo}
                          src={videoSrc}
                          autoPlay={isActive && motionEnabled}
                          muted
                          loop
                          playsInline
                          preload={isActive ? "auto" : "none"}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* OPEN BOTTOM STRIP: Left Hover-Refresh Numbers + Bottom-Right Fuller Paragraph */}
        <div className={styles.perkOpenStrip} data-perk-card="2">
          <div className={styles.perkProofGrid}>
            {PILLARS.map(pillar => {
              const isActive = pillar.id === activeId;
              return (
                <div
                  key={pillar.id}
                  aria-hidden={!isActive}
                  className={styles.perkProofPanel}
                  data-active={isActive ? "true" : "false"}
                >
                  <div className={styles.perkProofStats}>
                    {pillar.metrics.map(metric => (
                      <InteractiveMetricCard
                        key={metric.label}
                        metric={metric}
                        isActive={isActive}
                        sectionVisible={isShowcaseLive}
                      />
                    ))}
                  </div>

                  <p className={styles.perkProofMainText}>{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
