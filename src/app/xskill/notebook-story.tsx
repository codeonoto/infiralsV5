import Image from "next/image";
import { DeskStationeryProps } from "./desk-props";
import { DiaryPageHeader } from "./diary-header";
import {
  HandBookDoodle,
  HandCurvedArrow,
  HandHeart,
  HandHighlight,
  HandNoteDoodle,
  HandSmiley,
  HandSparkles,
  HandSquiggleUnderline,
  LeatherDebossMark,
} from "./hand-drawn";
import { assetPath } from "./study-links";
import styles from "./launch.module.css";

export type NotebookPetName = "loop" | "miso" | "scout" | "pip" | "ink";

const SPIRAL_COUNT = 14;

export function NotebookPet({
  name,
  className,
  sizes,
  priority = false,
}: {
  name: NotebookPetName;
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <Image
      className={className}
      src={`${assetPath}/notebook-${name}.webp`}
      alt=""
      width={640}
      height={640}
      sizes={sizes}
      priority={priority}
    />
  );
}

/** Realistic twin-wire antique brass spiral rings anchored along the notebook spine */
function SpiralBinding() {
  return (
    <div className={styles.spiralBinding} data-spiral-binding aria-hidden="true">
      {Array.from({ length: SPIRAL_COUNT }).map((_, i) => (
        <span key={i} className={styles.spiralLoopPair}>
          <span className={styles.spiralWire} />
          <span className={styles.spiralWire} />
        </span>
      ))}
    </div>
  );
}

/** Punched oval binder holes along the spine edge of pages & covers */
function PunchedHoles({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={side === "left" ? styles.punchedHolesLeft : styles.punchedHolesRight}
      aria-hidden="true"
    >
      {Array.from({ length: SPIRAL_COUNT }).map((_, i) => (
        <span key={i} className={styles.punchedHole} />
      ))}
    </div>
  );
}

/** Hand-torn kraft cardboard scraps, vintage book lines & botanical leaf sprig for the front collage */
function CoverKraftCollage() {
  return (
    <svg
      className={styles.coverCollageSvg}
      viewBox="0 0 452 606"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kraftTopGrad" x1="0" y1="0" x2="310" y2="410" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b98a5c" />
          <stop offset="55%" stopColor="#aa7b4e" />
          <stop offset="100%" stopColor="#996b41" />
        </linearGradient>
        <linearGradient id="kraftBottomGrad" x1="210" y1="330" x2="452" y2="606" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ba8d60" />
          <stop offset="60%" stopColor="#a8794c" />
          <stop offset="100%" stopColor="#96683f" />
        </linearGradient>
        <filter id="tornShadow" x="-8%" y="-8%" width="118%" height="118%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="3.2" floodColor="#3b2512" floodOpacity="0.24" />
        </filter>
      </defs>

      {/* Subtle vintage book-text scrap lines peeking at upper-right & lower-left */}
      <g fill="#5c4938" fillOpacity="0.28" fontFamily="Georgia, serif" fontSize="9">
        <text x="308" y="34">chapter notes and</text>
        <text x="316" y="49">worked examples,</text>
        <text x="304" y="64">kept together in</text>
        <text x="296" y="79">one open shelf for</text>
        <text x="310" y="94">steady revision.</text>
        <text x="342" y="110">practice makes</text>
        <text x="352" y="125">each idea click</text>
        <text x="358" y="140">without rush.</text>
        <text x="356" y="155">past papers,</text>
        <text x="352" y="170">marking schemes,</text>
        <text x="358" y="185">and calm study</text>
        <text x="364" y="200">routines.</text>

        <text x="34" y="392">open notes for</text>
        <text x="32" y="407">school and code,</text>
        <text x="34" y="422">ready whenever</text>
        <text x="32" y="437">you open a page.</text>
        <text x="34" y="452">read cleanly,</text>
        <text x="32" y="467">test yourself.</text>
      </g>

      {/* Top-Left Organic Hand-Torn Kraft Scrap (with subtle cream fibrous torn rim) */}
      <path
        d="M0 0 H352 L346 14 L350 26 L337 36 L340 49 L325 58 L322 72 L308 79 L302 95 L286 105 L282 120 L264 128 L256 143 L238 153 L232 169 L214 176 L207 192 L191 200 L189 216 L176 226 L173 242 L159 253 L156 269 L142 279 L141 296 L128 308 L124 326 L112 338 L108 355 L92 365 L86 382 L68 390 L61 404 L42 411 L30 422 L12 426 L0 434 Z"
        fill="#f0e3ce"
        transform="translate(2.2, 2.2)"
      />
      <path
        d="M0 0 H350 L344 14 L348 26 L335 36 L338 49 L323 58 L320 72 L306 79 L300 95 L284 105 L280 120 L262 128 L254 143 L236 153 L230 169 L212 176 L205 192 L189 200 L187 216 L174 226 L171 242 L157 253 L154 269 L140 279 L139 296 L126 308 L122 326 L110 338 L106 355 L90 365 L84 382 L66 390 L59 404 L40 411 L28 422 L10 426 L0 432 Z"
        fill="url(#kraftTopGrad)"
        filter="url(#tornShadow)"
      />

      {/* Bottom-Right Organic Hand-Torn Kraft Scrap */}
      <path
        d="M452 296 L437 306 L431 320 L414 329 L406 344 L388 352 L381 367 L363 376 L354 391 L336 401 L327 416 L308 426 L297 440 L276 449 L264 463 L244 470 L231 482 L211 490 L195 501 L0 502 V606 H452 Z"
        fill="#f0e3ce"
        transform="translate(-2.2, -2.2)"
      />
      <path
        d="M452 298 L439 308 L433 322 L416 331 L408 346 L390 354 L383 369 L365 378 L356 393 L338 403 L329 418 L310 428 L299 442 L278 451 L266 465 L246 472 L233 484 L213 492 L197 503 L0 504 V606 H452 Z"
        fill="url(#kraftBottomGrad)"
        filter="url(#tornShadow)"
      />
    </svg>
  );
}

/** Delicate pressed botanical sprig peeking behind Ink sticker */
function PressedLeafSprig() {
  return (
    <svg className={styles.coverBotanicalLeaf} viewBox="0 0 84 106" fill="none" aria-hidden="true">
      <path
        d="M42 100C40 76 41 48 45 14"
        stroke="#4f5f46"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M44 26C33 18 28 8 44 5C56 9 54 20 44 26Z"
        fill="#96aa86"
        stroke="#4a5a42"
        strokeWidth="1.4"
      />
      <path
        d="M42 50C24 44 12 31 18 19C32 21 41 35 42 50Z"
        fill="#a8ba98"
        stroke="#4a5a42"
        strokeWidth="1.4"
      />
      <path
        d="M43 56C59 49 72 37 66 25C53 28 44 41 43 56Z"
        fill="#8ea37e"
        stroke="#4a5a42"
        strokeWidth="1.4"
      />
      <path
        d="M41 78C23 73 11 61 16 49C30 51 39 64 41 78Z"
        fill="#9eb28e"
        stroke="#4a5a42"
        strokeWidth="1.4"
      />
      <path
        d="M42 82C59 77 71 65 66 53C52 55 43 68 42 82Z"
        fill="#899e79"
        stroke="#4a5a42"
        strokeWidth="1.4"
      />
    </svg>
  );
}

/** Original study-themed scalloped postage-stamp washi & woven ticking trim across lower cover */
function StudyStampWashiBand() {
  return (
    <div className={styles.coverStampBand} aria-hidden="true">
      <div className={styles.stampWashiRow}>
        {/* Stamp 1: Tiny open book */}
        <span className={styles.studyStamp}>
          <svg viewBox="0 0 28 22" fill="none">
            <path d="M3 5C7 3.8 11 4.4 14 6.4V17.6C11 15.8 7 15.4 3 16.6V5Z" stroke="#5b4330" strokeWidth="1.25" strokeLinejoin="round" />
            <path d="M25 5C21 3.8 17 4.4 14 6.4V17.6C17 15.8 21 15.4 25 16.6V5Z" stroke="#5b4330" strokeWidth="1.25" strokeLinejoin="round" />
          </svg>
        </span>
        {/* Stamp 2: Tiny botanical sprout */}
        <span className={styles.studyStamp}>
          <svg viewBox="0 0 26 22" fill="none">
            <path d="M13 18V8" stroke="#4f6448" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M13 11C9 10.5 6.5 7.5 8 4.8C10.8 5.2 12.8 8 13 11Z" fill="#9fb28e" stroke="#4f6448" strokeWidth="1.1" />
            <path d="M13 13C17 12.2 19.5 9.2 18 6.5C15.2 7 13.2 9.8 13 13Z" fill="#8ea37e" stroke="#4f6448" strokeWidth="1.1" />
          </svg>
        </span>
        {/* Stamp 3: Tiny 4-point star */}
        <span className={styles.studyStamp}>
          <svg viewBox="0 0 24 22" fill="none">
            <path d="M12 3.5C12.6 8.6 13.8 10 18.8 11C13.8 11.9 12.6 13.3 12 18.5C11.4 13.3 10.2 11.9 5.2 11C10.2 10 11.4 8.6 12 3.5Z" fill="#e8bf68" stroke="#6c4b27" strokeWidth="1.15" strokeLinejoin="round" />
          </svg>
        </span>
        {/* Stamp 4: Tiny checked quiz card */}
        <span className={styles.studyStamp}>
          <svg viewBox="0 0 24 22" fill="none">
            <rect x="4.5" y="3.5" width="15" height="15" rx="2" stroke="#5b4330" strokeWidth="1.2" />
            <path d="M8.5 11.2L11.2 13.8L16.2 8.2" stroke="#c85c2d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        {/* Stamp 5: Tiny pencil & dot */}
        <span className={styles.studyStamp}>
          <svg viewBox="0 0 24 22" fill="none">
            <path d="M6 16.5L15.8 6.7L18.3 9.2L8.5 19L5 19.8L6 16.5Z" stroke="#5b4330" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M14.2 8.3L16.7 10.8" stroke="#c85c2d" strokeWidth="1.2" />
          </svg>
        </span>
      </div>
      <span className={styles.wovenTickingTrim} />
    </div>
  );
}

export function XSkillNotebook() {
  return (
    <section
      className={styles.notebookStage}
      data-launch-stage
      aria-label="A handwritten note from INFIRALS about xSkill"
    >
      <div className={styles.notebookViewport}>
        {/* Desktop-only neatly arranged desk stationery (ruler, compass, pencil, eraser) */}
        <DeskStationeryProps />

        <div className={styles.notebookChassis} data-notebook-chassis>
          <div className={styles.notebookShadow} data-notebook-shadow aria-hidden="true" />

          {/* Antique Brass Twin-Wire Spiral Rings (anchored along spine — visible closed & open!) */}
          <SpiralBinding />

          {/* Back Warm Kraft Cardboard Cover */}
          <div className={styles.folioBack} data-folio-back>
            <span className={styles.kraftGrain} aria-hidden="true" />

            {/* Recessed Ivory Paper Block Seated Directly Inside Kraft Back Board */}
            <div className={styles.folioPaperWell}>
              <span className={styles.folioPageEdges} aria-hidden="true" />
              <span className={styles.folioRibbon} aria-hidden="true" />

              <ol className={styles.folioLeaves} data-notebook-pages aria-label="xSkill notebook pages">
                {/* Page 2 (Stationary Right Page Under Leaf 1) */}
                <li className={`${styles.folioLeaf} ${styles.folioLeafSecond}`} data-notebook-page="2">
                  <div className={styles.pageSheet}>
                    <PunchedHoles side="left" />
                    <span className={styles.pageTurnShadow} data-page2-shadow aria-hidden="true" />
                    <DiaryPageHeader heading="Looking ahead" entryNo="02" />

                    <div className={styles.pageRuledArea}>
                      <div className={styles.pageContent} data-page-ink="2">
                        <div className={styles.handBlock}>
                          <h2 className={styles.srOnly}>Where do we want to take it next?</h2>
                          <p className={`${styles.handLine} ${styles.handQuestion}`}>
                            Where do we want to <span className={styles.inkOrange}>take it next?</span>
                          </p>
                          <p className={styles.handLine}>
                            More subjects, more boards, and clear guides from school foundations to university study.
                            <HandSparkles />
                          </p>
                        </div>

                        <div className={styles.handBlock}>
                          <p className={styles.handLine}>
                            Keep the <HandHighlight tone="yellow">core library open</HandHighlight> for everyone.
                          </p>
                          <p className={styles.handLine}>
                            Open notes, past papers, and 3D rooms <HandBookDoodle /> without signing up first.
                          </p>
                        </div>

                        <div className={styles.handBlock}>
                          <p className={styles.handLine}>
                            <HandSquiggleUnderline>Want to save what you finish?</HandSquiggleUnderline>
                          </p>
                          <p className={styles.handLine}>
                            Use your <span className={styles.inkBrand}>INFIRALS</span> account to keep{" "}
                            <HandHighlight tone="peach">your progress and vault</HandHighlight> ready across sessions.
                            <HandHeart />
                          </p>
                        </div>
                      </div>
                    </div>

                    <NotebookPet name="pip" className={styles.pageCornerPet} sizes="96px" />

                    <div className={styles.pageFooter}>
                      <button
                        type="button"
                        className={styles.pageTurnControl}
                        data-notebook-jump="open"
                        aria-label="Turn back to page 1"
                      >
                        <span aria-hidden="true">←</span> Previous page
                      </button>
                      <span className={styles.pageFolio}>Page 2/2</span>
                    </div>
                  </div>
                </li>

                {/* Page 1 (Turning Leaf: Front = Page 1, Verso = Open Library Sketch + Scout) */}
                <li
                  className={`${styles.folioLeaf} ${styles.folioLeafFirst}`}
                  data-notebook-page="1"
                  data-notebook-leaf
                >
                  <div className={styles.leafFront}>
                    <PunchedHoles side="left" />
                    <span className={styles.coverCastShadow} data-cover-cast-shadow aria-hidden="true" />
                    <span className={styles.pageCurlSheen} data-page-curl-sheen aria-hidden="true" />
                    <DiaryPageHeader heading="A note from INFIRALS" entryNo="01" />

                    <div className={styles.pageRuledArea}>
                      <div className={styles.pageContent} data-page-ink="1">
                        <div className={styles.handBlock}>
                          <h2 className={styles.srOnly}>Why did we build xSkill?</h2>
                          <p className={`${styles.handLine} ${styles.handQuestion}`}>
                            Why did we build <span className={styles.inkOrange}>xSkill?</span>
                          </p>
                          <p className={styles.handLine}>
                            A chapter, its past paper, and the marking scheme usually end up on three different tabs.
                            <HandHeart />
                          </p>
                        </div>

                        <div className={styles.handBlock}>
                          <p className={styles.handLine}>
                            There is <HandHighlight tone="yellow">one quiet place</HandHighlight> for all of it now.
                          </p>
                          <p className={styles.handLine}>
                            Read a chapter cleanly <HandNoteDoodle /> try a timed mock, and check your own steps
                            <HandSmiley />
                          </p>
                        </div>

                        <div className={styles.handBlock}>
                          <p className={styles.handLine}>
                            <HandSquiggleUnderline>No paywall and no login to begin.</HandSquiggleUnderline>
                          </p>
                          <p className={styles.handLine}>
                            Open a shelf and <HandHighlight tone="peach">start studying</HandHighlight>
                            <HandSparkles /> at your own pace,{" "}
                            <span className={styles.inkOrange}>whenever you are ready.</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className={styles.pageFooter}>
                      <button
                        type="button"
                        className={styles.pageTurnControl}
                        data-notebook-jump="turned"
                        aria-label="Turn to page 2"
                      >
                        Scroll or tap to turn <span aria-hidden="true">→</span>
                      </button>
                      <span className={styles.pageFolio}>Page 1/2</span>
                    </div>
                  </div>

                  {/* Verso (Back of Page 1 revealed on Left when Leaf 1 turns) */}
                  <div className={styles.leafVerso} aria-hidden="true">
                    <PunchedHoles side="right" />
                    <div className={styles.versoCanvas} data-notebook-vision-art>
                      <Image
                        className={styles.librarySketch}
                        src={`${assetPath}/notebook-open-library.webp`}
                        alt=""
                        width={480}
                        height={480}
                        sizes="220px"
                      />
                      <NotebookPet name="scout" className={styles.versoPet} sizes="176px" />
                      <div className={styles.versoCaption}>
                        <p>More subjects, same open access.</p>
                        <HandCurvedArrow className={styles.versoArrow} />
                      </div>
                    </div>
                  </div>
                </li>
              </ol>
            </div>
          </div>

          {/* 3D Swinging Pinterest-Style Kraft Scrapbook Front Cover */}
          <div className={styles.folioCover} data-folio-cover>
            {/* Front Outer Kraft-Collage Cover */}
            <div className={styles.coverFront} aria-hidden="true">
              {/* Warm beige gingham center cloth pattern */}
              <span className={styles.coverGinghamCenter} />
              {/* Torn raw kraft cardboard scraps + vintage book-text peek */}
              <CoverKraftCollage />
              <span className={styles.kraftGrain} />
              {/* Punched spiral holes along left margin */}
              <PunchedHoles side="left" />

              {/* Top-Right Diagonal Blush-Gingham Washi Tape */}
              <span className={styles.coverWashiTop} />

              {/* Bottom Original Study Postage-Stamp Washi + Woven Ticking Ribbon Trim */}
              <StudyStampWashiBand />

              {/* Center Torn Warm Kraft Paper Title Scrap */}
              <div className={styles.coverKraftCard}>
                <span className={styles.kraftCardLine}>Read.</span>
                <span className={styles.kraftCardLine}>Practise.</span>
                <span className={`${styles.kraftCardLine} ${styles.kraftCardAccent}`}>xSkill.</span>
              </div>

              {/* Pressed Botanical Leaf + INFIRALS Pet Die-Cut Stickers */}
              <NotebookPet
                name="loop"
                className={styles.coverStickerLoop}
                sizes="(max-width: 760px) 28vw, 134px"
                priority
              />
              <div className={styles.coverLowerLeftGroup}>
                <PressedLeafSprig />
                <NotebookPet
                  name="ink"
                  className={styles.coverStickerInk}
                  sizes="(max-width: 760px) 20vw, 88px"
                  priority
                />
              </div>

              {/* Subtle Kraft-Stamped INFIRALS Emblem */}
              <LeatherDebossMark className={styles.coverKraftStamp} />
              <span className={styles.coverSheen} data-cover-sheen />
            </div>

            {/* Inner Raw Kraft Board Cover Lining (Visible on Left when Opened) */}
            <div className={styles.coverInside} aria-hidden="true">
              <span className={styles.kraftGrain} />
              <span className={styles.coverInsideCornerGingham} />
              <span className={styles.coverInsideGutter} />
              <PunchedHoles side="right" />

              <div className={styles.insideDeskCluster} data-notebook-origin-art>
                <div className={styles.insidePolaroidNote}>
                  <Image
                    className={styles.deskSketch}
                    src={`${assetPath}/notebook-desk-notes.webp`}
                    alt=""
                    width={480}
                    height={480}
                    sizes="195px"
                  />
                  <span className={styles.insideCaption}>From our desk</span>
                </div>

                <NotebookPet name="miso" className={styles.insideStickerMiso} sizes="158px" />
              </div>

              <LeatherDebossMark className={styles.coverInsideDeboss} />
            </div>
          </div>
        </div>
      </div>

      {/* Reduced-motion / fallback accessible side-by-side hint */}
      <p className={styles.staticSpreadHint}>
        Scroll down to open the notebook and turn the page, or read both notes above.
      </p>
    </section>
  );
}
