"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useMotionPreference } from "@/lib/motion-preference";

gsap.registerPlugin(ScrollTrigger);

const wideScreen = "(min-width: 900px) and (min-height: 580px)";

export function LaunchMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();

  useEffect(() => {
    const scope = rootRef.current;
    const masthead = scope?.querySelector<HTMLElement>("[data-launch-masthead]");
    const quoteScene = scope?.querySelector<HTMLElement>("[data-notebook-quote-scene]");
    if (!masthead) return;

    if (!enabled) {
      masthead.dataset.notebookStatic = "";
      if (quoteScene) quoteScene.dataset.quoteStatic = "";
      return () => {
        delete masthead.dataset.notebookStatic;
        if (quoteScene) delete quoteScene.dataset.quoteStatic;
      };
    }

    delete masthead.dataset.notebookStatic;
    if (quoteScene) delete quoteScene.dataset.quoteStatic;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const scope = rootRef.current;
    const surface = scope?.closest<HTMLElement>("[data-xskill-surface]");
    const masthead = scope?.querySelector<HTMLElement>("[data-launch-masthead]");
    const stage = masthead?.querySelector<HTMLElement>("[data-launch-stage]");
    const navbar = document.querySelector<HTMLElement>("[data-public-navbar][data-initial-tone=xskill]");
    if (!scope || !surface || !masthead || !stage || !navbar) return;

    const navbarHeight = () => navbar.getBoundingClientRect().height;
    const hashTarget = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const preserveJump =
      !!hashTarget &&
      scope.contains(hashTarget) &&
      Math.abs(hashTarget.getBoundingClientRect().top - navbarHeight()) < 24;

    // 1. Lenis smooth scroll synced with GSAP ticker & ScrollTrigger
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      anchors: true,
      prevent: node => !!node.closest('[role="dialog"]'),
    });

    const tick = (time: number) => lenis.raf(time * 1000);
    const syncVisibility = () => {
      gsap.ticker.remove(tick);
      if (!document.hidden) gsap.ticker.add(tick);
    };
    lenis.on("scroll", ScrollTrigger.update);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    const mm = gsap.matchMedia();

    // 2. Unified physical 3D leather folio opening + page turn choreography
    mm.add(
      { wide: wideScreen, narrow: "(max-width: 899px), (max-height: 579px)" },
      context => {
        const wide = Boolean(context.conditions?.wide);
        const chassis = stage.querySelector<HTMLElement>("[data-notebook-chassis]");
        const back = stage.querySelector<HTMLElement>("[data-folio-back]");
        const cover = stage.querySelector<HTMLElement>("[data-folio-cover]");
        const firstLeaf = stage.querySelector<HTMLElement>("[data-notebook-leaf]");
        if (!chassis || !back || !cover || !firstLeaf) return;

        masthead.dataset.notebookMotion = "";

        // Prepare hand-drawn SVG highlight brushes, squiggle underlines, and inline doodles per page
        const prepPageInk = (pageIndex: "1" | "2") => {
          const container = stage.querySelector<HTMLElement>(`[data-page-ink="${pageIndex}"]`);
          const highlights = container ? Array.from(container.querySelectorAll<SVGSVGElement>("[data-ink-highlight]")) : [];
          const squiggles = container ? Array.from(container.querySelectorAll<SVGPathElement>("[data-ink-squiggle]")) : [];
          const pops = container ? Array.from(container.querySelectorAll<SVGSVGElement>("[data-ink-pop]")) : [];

          if (highlights.length) {
            gsap.set(highlights, { scaleX: 0, transformOrigin: "left center" });
          }
          squiggles.forEach(path => {
            const len = path.getTotalLength();
            gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          });
          if (pops.length) {
            gsap.set(pops, { scale: 0.55, autoAlpha: 0, transformOrigin: "center center" });
          }

          return { highlights, squiggles, pops };
        };

        const ink1 = prepPageInk("1");
        const ink2 = prepPageInk("2");

        const centerPosition = () => {
          const header = navbarHeight();
          const top = header + Math.max(4, (innerHeight - header - stage.offsetHeight) / 2);
          return `top ${Math.round(top)}px`;
        };

        // Keep Z distances ultra-flat (<= 1px) and open scale at exact 1.0 so Chrome renders razor-sharp native vector text!
        // Closed: cover (z=0.8, zIndex=6) sits cleanly in front of back folio (z=0, zIndex=2).
        // Open (past -90deg): cover drops to (z=-0.5, zIndex=1) and back folio rises to (z=0, zIndex=5)
        // so Leaf 1's verso lands cleanly ON TOP of the inner kraft cover, while brass spiral rings stay at zIndex=12.
        gsap.set(chassis, { rotation: -4.5, scale: 0.97 });
        gsap.set(cover, { z: 0.8, zIndex: 6 });
        gsap.set(back, { z: 0, zIndex: 2 });
        gsap.set(firstLeaf, { z: 0.25, zIndex: 4 });

        const propSpreadX = () => Math.round(chassis.offsetWidth * 0.5 + 16);

        const notebook = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: centerPosition,
            end: () =>
              `+=${Math.round(
                gsap.utils.clamp(
                  wide ? 1280 : 920,
                  wide ? 1780 : 1320,
                  innerHeight * (wide ? 1.72 : 1.32),
                ),
              )}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.35,
            refreshPriority: 4,
            invalidateOnRefresh: true,
          },
        });

        notebook
          .addLabel("settle", 0)
          .addLabel("open", 0.13)
          .addLabel("ink1", 0.39)
          .addLabel("turn", 0.64)
          .addLabel("ink2", 0.80)
          // Beat 1: Fade hero intro & straighten tilted leather notebook cleanly into center focus
          .to("[data-launch-intro]", { y: -24, autoAlpha: 0, duration: 0.14, ease: "power1.in" }, "settle")
          .to(
            chassis,
            {
              rotation: 0,
              scale: 1,
              duration: 0.15,
              ease: "power2.out",
            },
            "settle",
          )
          // Beat 2: Physical spiral cover swings open -180deg while spread glides centered
          .to(
            chassis,
            {
              xPercent: wide ? 50 : 0,
              duration: 0.3,
              ease: "power2.inOut",
            },
            "open",
          )
          .to(
            cover,
            {
              rotationY: -180,
              duration: 0.3,
              ease: "power2.inOut",
            },
            "open",
          )
          // Drop front cover Z & z-index behind back folio cleanly as it crosses -90deg so Leaf 1 verso lands ON TOP of inner cover
          .set(cover, { z: -0.5, zIndex: 1 }, 0.28)
          .set(back, { z: 0, zIndex: 5 }, 0.28)
          .set(firstLeaf, { z: 0.25, zIndex: 6 }, 0.28)
          // Specular studio highlight glides across the swinging leather cover
          .to("[data-cover-sheen]", { opacity: 0.58, duration: 0.12, ease: "power1.in" }, "open")
          .to("[data-cover-sheen]", { opacity: 0, duration: 0.14, ease: "power1.out" }, 0.25)
          // Cover cast shadow sweeps smoothly off Page 1 as the cover lifts away
          .to(
            "[data-cover-cast-shadow]",
            {
              scaleX: 0.08,
              opacity: 0,
              duration: 0.24,
              ease: "power2.out",
            },
            0.16,
          )
          // Grounded studio shadow widens beneath the open two-page spread
          .to(
            "[data-notebook-shadow]",
            {
              scaleX: wide ? 1.78 : 1.12,
              xPercent: wide ? -36 : -4,
              opacity: 0.8,
              duration: 0.3,
              ease: "power2.inOut",
            },
            "open",
          )
          // Inside suede cover desk polaroid & Miso sticker settle gently into view
          .from(
            "[data-notebook-origin-art]",
            {
              x: -10,
              y: 10,
              rotation: -2.5,
              autoAlpha: 0,
              duration: 0.16,
              ease: "power2.out",
            },
            0.27,
          );

        // Stationery props start neatly close to the closed book and glide outward as the notebook opens
        if (wide) {
          notebook
            .to("[data-desk-prop='left-top']", { x: () => -propSpreadX(), y: -6, rotation: -6, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='left-bottom']", { x: () => -propSpreadX(), y: 8, rotation: 14, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='right-top']", { x: () => propSpreadX(), y: -6, rotation: 8, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='right-bottom']", { x: () => propSpreadX(), y: 8, rotation: -12, duration: 0.3, ease: "power2.inOut" }, "open");
        } else {
          notebook
            .to("[data-desk-prop='left-top']", { x: -10, y: -18, rotation: -95.5, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='right-top']", { x: 10, y: -18, rotation: -80.5, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='left-bottom']", { x: -10, y: 18, rotation: -78, duration: 0.3, ease: "power2.inOut" }, "open")
            .to("[data-desk-prop='right-bottom']", { x: 10, y: 18, rotation: -15, duration: 0.3, ease: "power2.inOut" }, "open");
        }

        // Beat 3: Living handwritten ink accents animate onto Page 1
        if (ink1.highlights.length) {
          notebook.to(
            ink1.highlights,
            { scaleX: 1, duration: 0.11, stagger: 0.04, ease: "power2.out" },
            "ink1",
          );
        }
        if (ink1.squiggles.length) {
          notebook.to(
            ink1.squiggles,
            { strokeDashoffset: 0, duration: 0.12, ease: "power1.inOut" },
            "ink1+=0.03",
          );
        }
        if (ink1.pops.length) {
          notebook.to(
            ink1.pops,
            { scale: 1, autoAlpha: 1, duration: 0.09, stagger: 0.025, ease: "back.out(1.9)" },
            "ink1+=0.02",
          );
        }

        // Beat 4: Physical paper leaf turn (Page 1 -> Page 2) with curl highlight & cast shadow
        notebook
          .to(
            firstLeaf,
            {
              rotationY: -180,
              duration: 0.21,
              ease: "power2.inOut",
            },
            "turn",
          )
          .to("[data-page-curl-sheen]", { opacity: 0.72, duration: 0.08, ease: "power1.in" }, "turn")
          .to("[data-page-curl-sheen]", { opacity: 0, duration: 0.1, ease: "power1.out" }, 0.73)
          .fromTo(
            "[data-page2-shadow]",
            { opacity: 0.42, scaleX: 1 },
            { opacity: 0, scaleX: 0.06, duration: 0.18, ease: "power2.out" },
            0.66,
          )
          .from(
            "[data-notebook-vision-art]",
            {
              x: 12,
              y: 10,
              autoAlpha: 0,
              duration: 0.13,
              ease: "power2.out",
            },
            0.74,
          );

        // Beat 5: Living handwritten ink accents animate onto Page 2
        if (ink2.highlights.length) {
          notebook.to(
            ink2.highlights,
            { scaleX: 1, duration: 0.1, stagger: 0.035, ease: "power2.out" },
            "ink2",
          );
        }
        if (ink2.squiggles.length) {
          notebook.to(
            ink2.squiggles,
            { strokeDashoffset: 0, duration: 0.1, ease: "power1.inOut" },
            "ink2+=0.02",
          );
        }
        if (ink2.pops.length) {
          notebook.to(
            ink2.pops,
            { scale: 1, autoAlpha: 1, duration: 0.08, stagger: 0.02, ease: "back.out(1.9)" },
            "ink2+=0.02",
          );
        }

        // Reading dwell at the end of Page 2 before releasing pin cleanly
        notebook.to({}, { duration: 0.08 }, 0.92);

        // Allow direct click/tap on the corner "Scroll or tap to turn" / "Previous page" controls
        const onJumpClick = (event: Event) => {
          const trigger = notebook.scrollTrigger;
          const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-notebook-jump]");
          if (!trigger || !btn) return;
          event.preventDefault();
          const targetProgress = btn.dataset.notebookJump === "turned" ? 0.95 : 0.58;
          const targetY = Math.round(trigger.start + (trigger.end - trigger.start) * targetProgress);
          lenis.scrollTo(targetY, { duration: 0.85, force: true });
        };

        stage.addEventListener("click", onJumpClick);

        return () => {
          stage.removeEventListener("click", onJumpClick);
          delete masthead.dataset.notebookMotion;
          gsap.set([chassis, back, cover, firstLeaf], { clearProps: "transform,zIndex" });
          gsap.set("[data-desk-prop]", { clearProps: "transform" });
        };
      },
      scope,
    );

    // 2.5 Pinned Quote -> Section 03 steady reveal (normal document scroll directly into Section 04 after unpin!)
    mm.add(
      "(min-width: 1px)",
      () => {
        const quoteScene = scope.querySelector<HTMLElement>("[data-notebook-quote-scene]");
        if (!quoteScene) return;

        const beats = Array.from(quoteScene.querySelectorAll<HTMLElement>("[data-quote-beat]"));
        const stepButtons = Array.from(quoteScene.querySelectorAll<HTMLButtonElement>("[data-quote-step]"));
        const progressRow = quoteScene.querySelector<HTMLElement>("[data-quote-progress]");
        const headerBlock = quoteScene.querySelector<HTMLElement>("[data-quote-header]");
        const showcaseHost = quoteScene.querySelector<HTMLElement>("[data-quote-showcase]");
        const card1 = quoteScene.querySelector<HTMLElement>("[data-perk-card='1']");
        const card2 = quoteScene.querySelector<HTMLElement>("[data-perk-card='2']");
        const glow = quoteScene.querySelector<HTMLElement>("[data-quote-glow]");
        const signoff = quoteScene.querySelector<HTMLElement>("[data-quote-signoff]");
        if (beats.length < 3 || !headerBlock) return;

        quoteScene.dataset.quoteMotion = "";
        quoteScene.dataset.pillarsRevealed = "false";

        const prepBeat = (beat: HTMLElement) => {
          const lines = Array.from(beat.querySelectorAll<HTMLElement>("[data-quote-line]"));
          const draws = Array.from(beat.querySelectorAll<SVGPathElement>("[data-quote-draw]"));
          const washes = Array.from(beat.querySelectorAll<SVGSVGElement>("[data-quote-wash]"));
          const pops = Array.from(beat.querySelectorAll<SVGSVGElement>("[data-quote-pop]"));

          draws.forEach(path => {
            const len = path.getTotalLength();
            gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          });
          if (washes.length) {
            gsap.set(washes, { scaleX: 0, transformOrigin: "left center" });
          }
          if (pops.length) {
            gsap.set(pops, { scale: 0.4, autoAlpha: 0, rotation: -18, transformOrigin: "center center" });
          }
          return { lines, draws, washes, pops };
        };

        const b0 = prepBeat(beats[0]);
        const b1 = prepBeat(beats[1]);
        const b2 = prepBeat(beats[2]);

        // Steady 1:1 scale throughout (no shrinking/growing); Beats 1-3 sit cleanly centered until glide-up
        const centerOffsetY = () => {
          const avail = window.innerHeight - navbarHeight();
          const headerH = headerBlock.offsetHeight;
          const padTop = parseFloat(getComputedStyle(quoteScene).paddingTop) || 0;
          return Math.max(0, Math.round((avail - headerH) * 0.44 - padTop));
        };

        if (progressRow) {
          gsap.set(progressRow, {
            clipPath: "inset(0 0% 0 0%)",
            autoAlpha: 1,
            y: 0,
            pointerEvents: "auto",
          });
        }
        gsap.set(beats[0], { autoAlpha: 1, pointerEvents: "auto" });
        gsap.set(b0.lines, { yPercent: 0, autoAlpha: 1 });
        gsap.set([beats[1], beats[2]], { autoAlpha: 0, pointerEvents: "none" });
        gsap.set([...b1.lines, ...b2.lines], { yPercent: 108, autoAlpha: 0 });
        if (signoff) gsap.set(signoff, { y: 12, autoAlpha: 0 });
        if (showcaseHost) {
          gsap.set(showcaseHost, { autoAlpha: 0, pointerEvents: "none" });
        }
        if (card1) gsap.set(card1, { y: 36, autoAlpha: 0 });
        if (card2) gsap.set(card2, { y: 36, autoAlpha: 0 });

        // Full 0.00 -> 1.00 story timeline: Beats 1-3 -> Section 03 cards reveal -> clean release to normal-scrolling Section 04
        const at = (n: number) => n;
        const dur = (n: number) => n;

        let activeIndex = -1;
        let pillarsShown = false;

        const syncState = (progress: number) => {
          const storyP = Math.min(1, progress);
          const nextIndex = storyP < 0.20 ? 0 : storyP < 0.44 ? 1 : 2;
          if (nextIndex !== activeIndex) {
            activeIndex = nextIndex;
            stepButtons.forEach((btn, idx) => {
              const isCurrent = idx === nextIndex;
              btn.dataset.active = isCurrent ? "true" : "false";
              btn.setAttribute("aria-pressed", String(isCurrent));
            });
            beats.forEach((beat, idx) => {
              beat.style.pointerEvents = idx === nextIndex ? "auto" : "none";
            });
          }

          if (progressRow) {
            progressRow.style.pointerEvents = storyP >= 0.65 ? "none" : "auto";
          }

          const shouldShowPillars = storyP >= 0.81;
          if (shouldShowPillars !== pillarsShown) {
            pillarsShown = shouldShowPillars;
            quoteScene.dataset.pillarsRevealed = shouldShowPillars ? "true" : "false";
            if (showcaseHost) {
              showcaseHost.style.pointerEvents = shouldShowPillars ? "auto" : "none";
            }
          }
        };
        syncState(0);

        const quoteTl = gsap.timeline({
          scrollTrigger: {
            trigger: quoteScene,
            start: () => `top ${Math.round(navbarHeight())}px`,
            end: () => `+=${Math.round(gsap.utils.clamp(1320, 1760, innerHeight * 1.85))}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.18,
            refreshPriority: 3,
            invalidateOnRefresh: true,
            onUpdate: self => syncState(self.progress),
            onRefresh: self => syncState(self.progress),
          },
        });

        // Beat 1 settle (story 0.00 -> 0.17)
        if (b0.draws.length) {
          quoteTl.to(b0.draws, { strokeDashoffset: 0, duration: dur(0.09), ease: "power2.out" }, at(0.02));
        }
        if (glow) {
          quoteTl.to(glow, { scale: 1.06, opacity: 0.9, duration: dur(0.16), ease: "none" }, at(0.02));
        }

        // Transition 1 -> 2 (story 0.18 -> 0.36)
        quoteTl
          .to(b0.lines, { yPercent: -108, autoAlpha: 0, duration: dur(0.075), stagger: dur(0.018), ease: "power2.in" }, at(0.18))
          .set(beats[0], { autoAlpha: 0 }, at(0.27))
          .set(beats[1], { autoAlpha: 1 }, at(0.23))
          .to(b1.lines, { yPercent: 0, autoAlpha: 1, duration: dur(0.09), stagger: dur(0.02), ease: "power3.out" }, at(0.24));

        if (b1.washes.length) {
          quoteTl.to(b1.washes, { scaleX: 1, duration: dur(0.075), ease: "power2.out" }, at(0.31));
        }
        if (b1.pops.length) {
          quoteTl.to(b1.pops, { scale: 1, autoAlpha: 1, rotation: 0, duration: dur(0.06), ease: "back.out(2.1)" }, at(0.33));
        }

        // Transition 2 -> 3 (story 0.42 -> 0.59)
        quoteTl
          .to(b1.lines, { yPercent: -108, autoAlpha: 0, duration: dur(0.075), stagger: dur(0.018), ease: "power2.in" }, at(0.42))
          .set(beats[1], { autoAlpha: 0 }, at(0.51))
          .set(beats[2], { autoAlpha: 1 }, at(0.47))
          .to(b2.lines, { yPercent: 0, autoAlpha: 1, duration: dur(0.09), stagger: dur(0.02), ease: "power3.out" }, at(0.48));

        if (b2.draws.length) {
          quoteTl.to(b2.draws, { strokeDashoffset: 0, duration: dur(0.075), stagger: dur(0.02), ease: "power2.out" }, at(0.54));
        }
        if (signoff) {
          quoteTl.to(signoff, { y: 0, autoAlpha: 1, duration: dur(0.07), ease: "power2.out" }, at(0.55));
        }
        if (glow) {
          quoteTl.to(glow, { scale: 1.12, opacity: 1, duration: dur(0.12), ease: "none" }, at(0.48));
        }

        // Step A (story 0.63 -> 0.70): 01-02-03 indicator wipes away smoothly in place
        if (progressRow) {
          quoteTl.to(
            progressRow,
            {
              clipPath: "inset(0 0% 0 100%)",
              autoAlpha: 0,
              y: -4,
              duration: dur(0.07),
              ease: "power2.inOut",
            },
            at(0.63),
          );
        }

        // Step B (story 0.67 -> 0.80): Beat 3 + "Built by INFIRALS." glides straight UP to y: 0 (1:1 steady scale, ZERO resize!)
        quoteTl.fromTo(
          headerBlock,
          { y: centerOffsetY },
          {
            y: 0,
            duration: dur(0.13),
            ease: "power2.inOut",
            immediateRender: true,
          },
          at(0.67),
        );

        if (glow) {
          quoteTl.to(glow, { y: -48, opacity: 0.45, duration: dur(0.13), ease: "none" }, at(0.67));
        }

        // Step C (story 0.81 -> 0.94): STRICTLY AFTER headerBlock reaches y: 0 — Card 1 & Card 2 glide cleanly in below "Built by INFIRALS." (ZERO overlap!)
        if (showcaseHost) {
          quoteTl.set(showcaseHost, { autoAlpha: 1 }, at(0.805));
        }
        if (card1) {
          quoteTl.to(
            card1,
            {
              y: 0,
              autoAlpha: 1,
              duration: dur(0.095),
              ease: "power3.out",
            },
            at(0.81),
          );
        }
        if (card2) {
          quoteTl.to(
            card2,
            {
              y: 0,
              autoAlpha: 1,
              duration: dur(0.095),
              ease: "power3.out",
            },
            at(0.845),
          );
        }

        // Short calm dwell after Section 03 finishes revealing, then release cleanly into normal scroll
        quoteTl.to({}, { duration: 0.06 }, 0.94);

        // Clicking 01 / 02 / 03 smoothly scrolls to that beat's settled focal point
        const beatProgressTargets = [0.10, 0.36, 0.61];
        const onStepClick = (event: Event) => {
          const trigger = quoteTl.scrollTrigger;
          const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-quote-step]");
          if (!trigger || !btn) return;
          event.preventDefault();
          const idx = Number(btn.dataset.quoteStep);
          const progress = beatProgressTargets[idx] ?? 0.10;
          const targetY = Math.round(trigger.start + (trigger.end - trigger.start) * progress);
          lenis.scrollTo(targetY, { duration: 0.85, force: true });
        };

        quoteScene.addEventListener("click", onStepClick);

        return () => {
          quoteScene.removeEventListener("click", onStepClick);
          delete quoteScene.dataset.quoteMotion;
          delete quoteScene.dataset.pillarsRevealed;
          gsap.set([headerBlock, ...beats, ...b0.lines, ...b1.lines, ...b2.lines], {
            clearProps: "transform,opacity,visibility,pointerEvents",
          });
          if (progressRow) gsap.set(progressRow, { clearProps: "transform,opacity,visibility,clipPath,pointerEvents" });
          if (showcaseHost) gsap.set(showcaseHost, { clearProps: "opacity,visibility,pointerEvents" });
          if (card1) gsap.set(card1, { clearProps: "transform,opacity,visibility" });
          if (card2) gsap.set(card2, { clearProps: "transform,opacity,visibility" });
          if (signoff) gsap.set(signoff, { clearProps: "transform,opacity,visibility" });
          if (glow) gsap.set(glow, { clearProps: "transform,opacity" });
        };
      },
      scope,
    );

    // 2.8 Open Spiral FAQ Notebook — Hero-identical scroll-driven 3D physical page turn (zero flicker!)
    mm.add(
      "(min-width: 900px) and (min-height: 620px)",
      () => {
        const faqSection = scope.querySelector<HTMLElement>("[data-faq-section]");
        const faqStage = faqSection?.querySelector<HTMLElement>("[data-faq-stage]");
        const faqLeaf = faqStage?.querySelector<HTMLElement>("[data-faq-leaf]");
        if (!faqSection || !faqStage || !faqLeaf) return;

        const curlSheen = faqStage.querySelector<HTMLElement>("[data-faq-curl-sheen]");
        const page2Shadow = faqStage.querySelector<HTMLElement>("[data-faq-page2-shadow]");

        gsap.set(faqLeaf, { rotationY: 0, z: 0.4, force3D: true });
        if (curlSheen) gsap.set(curlSheen, { opacity: 0 });
        if (page2Shadow) gsap.set(page2Shadow, { opacity: 0.36, scaleX: 1 });

        let turned = false;
        const syncFaqSide = (progress: number) => {
          const nextTurned = progress >= 0.5;
          if (nextTurned !== turned) {
            turned = nextTurned;
            faqStage.dataset.faqTurned = nextTurned ? "true" : "false";
          }
        };
        faqStage.dataset.faqTurned = "false";

        const faqTl = gsap.timeline({
          scrollTrigger: {
            trigger: faqSection,
            start: () => `top ${Math.round(navbarHeight())}px`,
            end: () => `+=${Math.round(gsap.utils.clamp(720, 1020, innerHeight * 1.0))}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.25,
            refreshPriority: 2,
            invalidateOnRefresh: true,
            onUpdate: self => syncFaqSide(self.progress),
            onRefresh: self => syncFaqSide(self.progress),
          },
        });

        // Spread 1 dwell (0.00 -> 0.20) -> butter-smooth Hero 3D flip (0.20 -> 0.76) -> Spread 2 dwell (0.76 -> 1.00)
        faqTl
          .to({}, { duration: 0.2 }, 0)
          .to(faqLeaf, { rotationY: -180, duration: 0.56, ease: "power2.inOut" }, 0.2);

        if (curlSheen) {
          faqTl
            .to(curlSheen, { opacity: 0.68, duration: 0.18, ease: "power1.in" }, 0.24)
            .to(curlSheen, { opacity: 0, duration: 0.22, ease: "power1.out" }, 0.52);
        }

        if (page2Shadow) {
          faqTl.to(page2Shadow, { opacity: 0, scaleX: 0.06, duration: 0.42, ease: "power2.out" }, 0.32);
        }

        faqTl.to({}, { duration: 0.24 }, 0.76);

        const onFaqJump = (event: Event) => {
          const trigger = faqTl.scrollTrigger;
          const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-faq-jump]");
          if (!trigger || !btn) return;
          event.preventDefault();
          const targetProgress = btn.dataset.faqJump === "spread2" ? 0.9 : 0.08;
          const targetY = Math.round(trigger.start + (trigger.end - trigger.start) * targetProgress);
          lenis.scrollTo(targetY, { duration: 0.85, force: true });
        };

        faqStage.addEventListener("click", onFaqJump);

        return () => {
          faqStage.removeEventListener("click", onFaqJump);
          delete faqStage.dataset.faqTurned;
          gsap.set(faqLeaf, { clearProps: "transform" });
          if (curlSheen) gsap.set(curlSheen, { clearProps: "opacity" });
          if (page2Shadow) gsap.set(page2Shadow, { clearProps: "opacity,transform" });
        };
      },
      scope,
    );

    // 3. Masked Hero Entrance, Magnetic Pull, Paper Sheen & Unified Reveals
    const ctx = gsap.context(() => {
      const cleanups: Array<() => void> = [];

      const underlinePaths = scope.querySelectorAll<SVGPathElement>("[data-draw-underline]");
      underlinePaths.forEach(path => {
        const length = path.getTotalLength();
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      });

      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .from("[data-launch-stamp]", { y: 8, autoAlpha: 0, duration: 0.42, clearProps: "transform,opacity,visibility" })
        .from("[data-launch-title]", { yPercent: 108, duration: 0.72, stagger: 0.08, clearProps: "transform" }, 0.05)
        .to(underlinePaths, { strokeDashoffset: 0, duration: 0.56, stagger: 0.08, ease: "power2.out" }, 0.34)
        .from(
          "[data-launch-actions]",
          { y: 14, autoAlpha: 0, duration: 0.52, stagger: 0.07, clearProps: "transform,opacity,visibility" },
          0.24,
        );

      if (window.matchMedia("(pointer: fine)").matches) {
        const magnetics = Array.from(surface.querySelectorAll<HTMLElement>("[data-magnetic]"));
        for (const el of magnetics) {
          const xTo = gsap.quickTo(el, "x", { duration: 0.38, ease: "power3.out" });
          const yTo = gsap.quickTo(el, "y", { duration: 0.38, ease: "power3.out" });

          const onMove = (event: PointerEvent) => {
            const rect = el.getBoundingClientRect();
            const rx = (event.clientX - rect.left) / rect.width - 0.5;
            const ry = (event.clientY - rect.top) / rect.height - 0.5;
            xTo(rx * 8);
            yTo(ry * 6);
          };

          const onLeave = () => {
            xTo(0);
            yTo(0);
          };

          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerleave", onLeave);
          });
        }

        const sheenCards = Array.from(surface.querySelectorAll<HTMLElement>("[data-sheen-card]"));
        for (const card of sheenCards) {
          const onMove = (event: PointerEvent) => {
            const rect = card.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            card.style.setProperty("--mx", `${x.toFixed(1)}%`);
            card.style.setProperty("--my", `${y.toFixed(1)}%`);
          };
          card.addEventListener("pointermove", onMove);
          cleanups.push(() => card.removeEventListener("pointermove", onMove));
        }
      }

      const headings = Array.from(surface.querySelectorAll<HTMLElement>("[data-launch-heading]"));
      if (headings.length > 0) {
        gsap.set(headings, { y: 20, autoAlpha: 0 });
        ScrollTrigger.batch(headings, {
          start: "clamp(top 95%)",
          once: true,
          onEnter: batch => {
            gsap.to(batch, {
              y: 0,
              autoAlpha: 1,
              duration: 0.62,
              stagger: 0.06,
              ease: "power4.out",
              clearProps: "transform,opacity,visibility",
            });
          },
        });
      }

      const reveals = Array.from(surface.querySelectorAll<HTMLElement>("[data-launch-reveal]"));
      if (reveals.length > 0) {
        gsap.set(reveals, { y: 18, autoAlpha: 0 });
        ScrollTrigger.batch(reveals, {
          start: "clamp(top 95%)",
          once: true,
          onEnter: batch => {
            gsap.to(batch, {
              y: 0,
              autoAlpha: 1,
              duration: 0.62,
              stagger: 0.08,
              ease: "power4.out",
              clearProps: "transform,opacity,visibility",
            });
          },
        });
      }

      const trustPills = Array.from(surface.querySelectorAll<HTMLElement>("[data-trust-pill]"));
      if (trustPills.length > 0) {
        gsap.set(trustPills, { y: 14, scale: 0.94, autoAlpha: 0 });
        ScrollTrigger.batch(trustPills, {
          start: "clamp(top 92%)",
          once: true,
          onEnter: batch => {
            gsap.to(batch, {
              y: 0,
              scale: 1,
              autoAlpha: 1,
              duration: 0.52,
              stagger: 0.06,
              ease: "power4.out",
              clearProps: "transform,opacity,visibility",
            });
          },
        });
      }

      for (const group of Array.from(surface.querySelectorAll<HTMLElement>("[data-launch-stagger]"))) {
        const items = Array.from(group.children);
        if (items.length === 0) continue;
        gsap.set(items, { y: 16, autoAlpha: 0 });
        ScrollTrigger.create({
          trigger: group,
          start: "clamp(top 92%)",
          once: true,
          onEnter: () => {
            gsap.to(items, {
              y: 0,
              autoAlpha: 1,
              duration: 0.56,
              stagger: 0.07,
              ease: "power4.out",
              clearProps: "transform,opacity,visibility",
            });
          },
        });
      }

      for (const pet of Array.from(surface.querySelectorAll<HTMLElement>("[data-launch-pet]"))) {
        gsap.from(pet, {
          y: 18,
          rotation: -3,
          autoAlpha: 0,
          duration: 0.66,
          ease: "power4.out",
          clearProps: "transform,opacity,visibility",
          scrollTrigger: {
            trigger: pet,
            start: "clamp(top 92%)",
            once: true,
          },
        });
      }

      return () => {
        cleanups.forEach(fn => fn());
      };
    }, surface);

    ScrollTrigger.refresh();
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });

    if (preserveJump && hashTarget) {
      window.scrollTo({ top: hashTarget.getBoundingClientRect().top + window.scrollY - navbarHeight(), behavior: "instant" });
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", syncVisibility);
      gsap.ticker.remove(tick);
      lenis.destroy();
      ctx.revert();
      mm.revert();
    };
  }, [enabled]);

  return <div ref={rootRef}>{children}</div>;
}
