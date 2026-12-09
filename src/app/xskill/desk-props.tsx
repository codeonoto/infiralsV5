import styles from "./launch.module.css";

/**
 * Bespoke top-down stationery props neatly arranged around the closed xSkill
 * spiral diary on desktop, smoothly gliding outward as the notebook opens:
 * wooden centimeter ruler (left), drafting compass (lower-left),
 * detached hexagonal wooden pencil (right), and a minimalist cream block eraser
 * in a kraft-and-terracotta study sleeve (lower-right).
 */
export function DeskStationeryProps() {
  return (
    <div className={styles.deskProps} aria-hidden="true">
      {/* Left: Warm Birch Wooden Centimeter Ruler (vertical neat alignment) */}
      <div className={`${styles.deskProp} ${styles.propRuler}`} data-desk-prop="left-top">
        <svg viewBox="0 0 56 268" fill="none" className={styles.propSvg}>
          <defs>
            <linearGradient id="xskillWoodRulerV" x1="0" y1="0" x2="56" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ecd0a2" />
              <stop offset="50%" stopColor="#dfb980" />
              <stop offset="100%" stopColor="#c79c60" />
            </linearGradient>
          </defs>
          <rect x="4" y="2" width="46" height="264" rx="5" fill="url(#xskillWoodRulerV)" stroke="#8b6637" strokeWidth="1.2" />
          <line x1="9" y1="6" x2="9" y2="262" stroke="#f7e4c1" strokeOpacity="0.65" strokeWidth="1" />
          {/* Subtle beveled right measurement edge */}
          <rect x="44" y="3" width="5" height="262" rx="1.5" fill="#b48a4e" fillOpacity="0.38" />
          {/* Fine centimeter & half-centimeter ticks along right edge facing the notebook */}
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
            fillOpacity="0.52"
            fontSize="6.2"
            letterSpacing="1.8"
            fontFamily="ui-monospace, monospace"
            transform="rotate(-90 16 134)"
          >
            CM · INFIRALS DESK
          </text>
        </svg>
      </div>

      {/* Lower-Left: Student Brushed-Steel & Brass Geometry Compass */}
      <div className={`${styles.deskProp} ${styles.propCompass}`} data-desk-prop="left-bottom">
        <svg viewBox="0 0 118 190" fill="none" className={styles.propSvg}>
          <defs>
            <linearGradient id="xskillSteel" x1="0" y1="0" x2="118" y2="190" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e3e6ea" />
              <stop offset="45%" stopColor="#b9c0c9" />
              <stop offset="100%" stopColor="#828a94" />
            </linearGradient>
            <linearGradient id="xskillBrass" x1="44" y1="18" x2="74" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f0d188" />
              <stop offset="55%" stopColor="#c99d4a" />
              <stop offset="100%" stopColor="#8d6827" />
            </linearGradient>
          </defs>
          <rect x="53.5" y="4" width="11" height="22" rx="4" fill="url(#xskillBrass)" stroke="#684c1b" strokeWidth="1" />
          <line x1="56.5" y1="7" x2="56.5" y2="23" stroke="#76561f" strokeWidth="0.8" />
          <line x1="59" y1="7" x2="59" y2="23" stroke="#76561f" strokeWidth="0.8" />
          <line x1="61.5" y1="7" x2="61.5" y2="23" stroke="#76561f" strokeWidth="0.8" />
          <path d="M54 40L24 150L31 153L60 44Z" fill="url(#xskillSteel)" stroke="#5c636c" strokeWidth="1" strokeLinejoin="round" />
          <path d="M25.5 150L19 182L30 152Z" fill="#5e646d" />
          <path d="M64 40L94 148L86 151L58 44Z" fill="url(#xskillSteel)" stroke="#5c636c" strokeWidth="1" strokeLinejoin="round" />
          <rect x="81" y="138" width="14" height="17" rx="2.5" transform="rotate(-16 81 138)" fill="url(#xskillBrass)" stroke="#684c1b" strokeWidth="0.9" />
          <path d="M90 154L99 178L94 152Z" fill="#322d2a" />
          <path d="M38 106Q59 114 80 106" stroke="#7c848f" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="55" y="102" width="8" height="11" rx="2" fill="url(#xskillBrass)" stroke="#684c1b" strokeWidth="0.8" />
          <circle cx="59" cy="37" r="14" fill="url(#xskillBrass)" stroke="#684c1b" strokeWidth="1.2" />
          <circle cx="59" cy="37" r="5.5" fill="#d7dce2" stroke="#5c636c" strokeWidth="1" />
        </svg>
      </div>

      {/* Right: Detached Hexagonal Wooden Pencil */}
      <div className={`${styles.deskProp} ${styles.propPencil}`} data-desk-prop="right-top">
        <svg viewBox="0 0 36 270" fill="none" className={styles.propSvg}>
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

      {/* Lower-Right: Aesthetic Minimalist Japanese-Style Cream Block Eraser in Kraft Sleeve */}
      <div className={`${styles.deskProp} ${styles.propEraser}`} data-desk-prop="right-bottom">
        <svg viewBox="0 0 84 128" fill="none" className={styles.propSvg}>
          <defs>
            <linearGradient id="xskillRubberBlock" x1="12" y1="6" x2="72" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fffdf9" />
              <stop offset="68%" stopColor="#f3ede1" />
              <stop offset="100%" stopColor="#ded5c4" />
            </linearGradient>
            <linearGradient id="xskillEraserSleeve" x1="10" y1="42" x2="74" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#cda67d" />
              <stop offset="55%" stopColor="#b98e62" />
              <stop offset="100%" stopColor="#9c7249" />
            </linearGradient>
          </defs>
          {/* Soft bevelled cream vinyl rubber peeking out of sleeve */}
          <path
            d="M19 8C24 6.5 60 6.5 65 8C69 9.2 71 13 71 17V48H13V17C13 13 15 9.2 19 8Z"
            fill="url(#xskillRubberBlock)"
            stroke="#c5baa7"
            strokeWidth="1.1"
          />
          {/* Subtle top specular bevel on vinyl rubber */}
          <path d="M20 11.5H63" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
          {/* Gentle rounded worn upper-left corner shading */}
          <path d="M16 14C17.5 11.5 21 10.5 24 10.5" stroke="#e4dac8" strokeWidth="1.2" strokeLinecap="round" />
          {/* Soft shadow where rubber meets paper sleeve */}
          <rect x="13" y="42" width="58" height="6" fill="#6f573d" fillOpacity="0.16" />

          {/* Minimalist textured kraft paper sleeve with curved thumb notch */}
          <path
            d="M11 44H30C33.5 48.2 50.5 48.2 54 44H73V116C73 119.3 70.3 122 67 122H17C13.7 122 11 119.3 11 116V44Z"
            fill="url(#xskillEraserSleeve)"
            stroke="#7d5936"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Left light highlight & right fold depth on paper sleeve */}
          <line x1="14.5" y1="46" x2="14.5" y2="119" stroke="#e5c8a4" strokeOpacity="0.5" strokeWidth="1.4" />
          <line x1="69.5" y1="46" x2="69.5" y2="119" stroke="#664526" strokeOpacity="0.32" strokeWidth="1.4" />

          {/* Clean stationery stripe band (cream + terracotta + charcoal) */}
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
    </div>
  );
}
