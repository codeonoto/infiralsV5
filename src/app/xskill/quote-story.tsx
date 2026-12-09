import type { ReactNode } from "react";
import styles from "./launch.module.css";

/** Fine tapered hand-drawn ink underline for Beat 1 ("clearly.") */
function QuoteSingleStroke() {
  return (
    <svg
      className={styles.quoteInkSvg}
      viewBox="0 0 184 16"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        data-quote-draw
        d="M3 11.5C44 5.5 118 4 181 9.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Sunlit hand-drawn highlighter brush behind Beat 2 ("click.") */
function QuoteHighlighterWash() {
  return (
    <svg
      className={styles.quoteWashSvg}
      viewBox="0 0 160 44"
      fill="none"
      preserveAspectRatio="none"
      data-quote-wash
      aria-hidden="true"
    >
      <path
        d="M6 16C48 11 112 10 155 15L152 36C106 40 42 40 4 35L6 16Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Tiny hand-drawn ink sparkle burst popping beside Beat 2 ("click.") */
function QuoteSparklePop() {
  return (
    <svg
      className={styles.quoteSparkleSvg}
      viewBox="0 0 32 32"
      fill="none"
      data-quote-pop
      aria-hidden="true"
    >
      <path
        d="M15 3.5L17.2 12.2L26 14.5L17.2 16.8L15 25.5L12.8 16.8L4 14.5L12.8 12.2L15 3.5Z"
        fill="currentColor"
      />
      <path
        d="M25.5 4.5L26.4 7.6L29.5 8.5L26.4 9.4L25.5 12.5L24.6 9.4L21.5 8.5L24.6 7.6L25.5 4.5Z"
        fill="currentColor"
        fillOpacity="0.72"
      />
    </svg>
  );
}

/** Graceful hand-drawn double swoosh underline for Beat 3 ("at your own pace.") */
function QuoteDoubleSwoosh() {
  return (
    <svg
      className={styles.quoteDoubleSvg}
      viewBox="0 0 280 20"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        data-quote-draw
        d="M4 9.5C74 4 196 3.5 276 8.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        data-quote-draw
        d="M28 16C96 12 198 11.5 256 15"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeOpacity="0.68"
        strokeLinecap="round"
      />
    </svg>
  );
}

const QUOTE_STEPS = [
  { id: "0", label: "01", aria: "Show statement 1 of 3" },
  { id: "1", label: "02", aria: "Show statement 2 of 3" },
  { id: "2", label: "03", aria: "Show statement 3 of 3" },
] as const;

export function XSkillQuoteStory({ children }: { children?: ReactNode }) {
  return (
    <section
      id="pillars"
      className={styles.notebookQuoteScene}
      aria-labelledby="pillars-heading"
      data-notebook-quote-scene
    >
      <span className={styles.quoteAmbientGlow} data-quote-glow aria-hidden="true" />

      <div className={styles.quoteStageInner} data-quote-stage-inner>
        {/* Top Editorial Quote Block: starts centered for Beats 1-3, then Beat 3 glides UP to become Section 03's heading */}
        <div className={styles.quoteHeaderBlock} data-quote-header>
          {/* Minimal editorial step indicator (wipes away smoothly in place as Beat 3 transforms into the section heading) */}
          <div
            className={styles.quoteProgressRow}
            data-quote-progress
            role="group"
            aria-label="Quote progression"
          >
            {QUOTE_STEPS.map((step, index) => (
              <button
                key={step.id}
                type="button"
                className={styles.quoteStepBtn}
                data-quote-step={step.id}
                data-active={index === 0 ? "true" : "false"}
                aria-label={step.aria}
                aria-pressed={index === 0}
              >
                <span className={styles.quoteStepNum}>{step.label}</span>
                <span className={styles.quoteStepBar} aria-hidden="true" />
              </button>
            ))}
          </div>

          {/* Stacked editorial manifesto beats that morph smoothly on pinned scroll */}
          <div className={styles.quoteDeck} data-notebook-quote>
            {/* Beat 1 */}
            <blockquote className={styles.quoteBeat} data-quote-beat="0">
              <p className={styles.quoteParagraph}>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    Every tough chapter looks heavy
                  </span>
                </span>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    until someone explains it{" "}
                    <em className={styles.quoteAccent}>
                      clearly.
                      <QuoteSingleStroke />
                    </em>
                  </span>
                </span>
              </p>
            </blockquote>

            {/* Beat 2 */}
            <blockquote className={styles.quoteBeat} data-quote-beat="1">
              <p className={styles.quoteParagraph}>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    Read a clean page, try a past paper,
                  </span>
                </span>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    and watch the tricky parts{" "}
                    <em className={`${styles.quoteAccent} ${styles.quoteWashHost}`}>
                      <QuoteHighlighterWash />
                      <span className={styles.quoteWashLabel}>click.</span>
                      <QuoteSparklePop />
                    </em>
                  </span>
                </span>
              </p>
            </blockquote>

            {/* Beat 3: Becomes the permanent heading above Section 03's two interactive showcase cards */}
            <div className={styles.quoteBeat} data-quote-beat="2">
              <h2 id="pillars-heading" className={styles.quoteParagraph}>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    Everything you need to learn well,
                  </span>
                </span>
                <span className={styles.quoteLineClip}>
                  <span className={styles.quoteLine} data-quote-line>
                    kept open{" "}
                    <em className={styles.quoteAccent}>
                      at your own pace.
                      <QuoteDoubleSwoosh />
                    </em>
                  </span>
                </span>
              </h2>
            </div>
          </div>

          {/* Quiet handwritten study note arriving softly with Beat 3, staying directly above Section 03's cards */}
          <p className={styles.quoteSignoff} data-quote-signoff>
            Free notes, past papers, and timed mocks. Built by INFIRALS.
          </p>
        </div>

        {/* Section 03 Two-Card Interactive Showcase: glides smoothly in directly below "Built by INFIRALS." */}
        {children ? (
          <div className={styles.quoteShowcaseHost} data-quote-showcase>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}
