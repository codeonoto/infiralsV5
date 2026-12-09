import Image from "next/image";
import {
  Cedarville_Cursive,
  DM_Sans,
  Epilogue,
  Fraunces,
  Geist,
  Instrument_Serif,
  Sue_Ellen_Francisco,
} from "next/font/google";
import { DrawUnderlineLink } from "@/components/ui/draw-random-underline";
import { xSkillSearch } from "@/content/search";
import { xSkillLaunchPath, xSkillUrl } from "@/content/site";
import { searchPageMetadata } from "@/lib/metadata";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import { DualArrow } from "./chrome";
import { MarkerUnderline } from "./hand-drawn";
import { LaunchMotion } from "./launch-motion";
import { XSkillNotebook } from "./notebook-story";
import { PillarShowcaseSection } from "./pillar-showcase";
import { XSkillQuoteStory } from "./quote-story";
import { StoryEndingSections } from "./story-ending";
import { assetPath } from "./study-links";
import { ValueAndStudioSections } from "./value-and-studio";
import styles from "./launch.module.css";

const heroDisplay = Epilogue({
  subsets: ["latin"],
  weight: "900",
  variable: "--xskill-hero-display",
  display: "swap",
});

const heroCopy = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--xskill-hero-copy",
  display: "swap",
});

const heroQuote = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--xskill-hero-quote",
  display: "swap",
});

const editorial = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--xskill-editorial",
  display: "swap",
});

const sans = Geist({
  subsets: ["latin"],
  variable: "--xskill-sans",
  display: "swap",
});

const notebookPen = Cedarville_Cursive({
  subsets: ["latin"],
  weight: "400",
  variable: "--xskill-notebook-pen",
  display: "swap",
});

const notebookLabel = Sue_Ellen_Francisco({
  subsets: ["latin"],
  weight: "400",
  variable: "--xskill-notebook-label",
  display: "swap",
});

export const metadata = searchPageMetadata(xSkillLaunchPath);

export default function XSkillLaunchPage() {
  const schema = webPageSchema({
    path: xSkillLaunchPath,
    name: `${xSkillSearch.title} | INFIRALS`,
    description: xSkillSearch.description,
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "xSkill", href: xSkillLaunchPath },
    ],
  });

  return (
    <div
      className={`${styles.surface} ${editorial.variable} ${sans.variable} ${heroDisplay.variable} ${heroCopy.variable} ${heroQuote.variable} ${notebookPen.variable} ${notebookLabel.variable}`}
      data-xskill-surface
    >
      <main id="main" className={styles.page} data-nav-tone="white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }}
        />
        <LaunchMotion>
          {/* Section 01: Hero Masthead + Interactive 3D Spiral Notebook */}
          <header
            className={`${styles.masthead} ${notebookPen.variable} ${notebookLabel.variable}`}
            data-launch-masthead
          >
            <div className={`${styles.frame} ${styles.hero}`}>
              <div className={styles.heroCopy} data-launch-intro>
                <p className={styles.status} data-launch-stamp>
                  <span aria-hidden="true" /> xSkill by INFIRALS is live
                </p>
                <h1 className={styles.heroHeadline}>
                  <span className={styles.lineMask}>
                    <span data-launch-title>Open education.</span>
                  </span>{" "}
                  <span className={styles.lineMask}>
                    <span data-launch-title>
                      Study at{" "}
                      <span className={styles.marked}>
                        your pace.
                        <MarkerUnderline className={styles.heroUnderlineSvg} />
                      </span>
                    </span>
                  </span>
                </h1>
                <DrawUnderlineLink
                  className={styles.heroAction}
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
                  trailing={<DualArrow size={15} />}
                  data-launch-actions
                />
              </div>

              <div className={styles.notebookFlow}>
                <XSkillNotebook />
              </div>
            </div>
          </header>

          {/* Section 02 + 03: Pinned Editorial Quote -> Beat 3 Morphs Into Section 03 Showcase Heading */}
          <XSkillQuoteStory>
            <PillarShowcaseSection />
          </XSkillQuoteStory>

          {/* Section 04: Perk 4-Column Value Bento (rises cleanly over pinned Section 03 on desktop) */}
          <ValueAndStudioSections />

          {/* Sections 05 to 09: Superr Doodles, Clipboard & Sticky Stack, Spiral FAQ, Cutting-Mat CTA, Closing Quote */}
          <StoryEndingSections />
        </LaunchMotion>
      </main>
    </div>
  );
}
