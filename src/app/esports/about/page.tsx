import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { EsportsHero } from "@/components/esports/esports-hero";
import { EsportsHeaderBlend } from "@/components/esports/esports-header-blend";
import { EsportsChapterMotion } from "@/components/esports/esports-chapter-motion";
import { AboutNavigation } from "@/components/company/about-navigation";
import { KeywordText } from "@/components/keyword-text";
import { Icon } from "@/components/icon";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import company from "@/components/company/company.module.css";
import styles from "../esports.module.css";
import { esportsDisplay } from "../fonts";

export const metadata: Metadata = pageMetadata("About INFIRALS Esports", "Our plans for competitive gaming teams, target games and community rules. No active rosters are announced.", "/esports/about");

const chapters = [["team-search", "The next team"], ["arenas", "The games"], ["team-rules", "Our rules"]];
const arenas = [
  { platform: "FOR PC GAMERS", games: [
    ["Minecraft", "minecraft.svg"], ["Valorant", "valorant.webp"], ["Counter-Strike 2", "counter-strike.webp"],
    ["PUBG", "pubg.webp"], ["Rainbow Six Siege", "rainbow-six.webp"], ["EA Sports FC", "ea-fc.svg"],
  ] },
  { platform: "FOR MOBILE GAMERS", games: [
    ["BGMI", "bgmi.webp"], ["Call of Duty Mobile", "cod-mobile.webp"], ["Free Fire", "free-fire.webp"],
  ] },
];
const rules = [
  ["NO CHEATING.", "Play fair. No cheats, exploits, account boosting, or deliberate abuse of game systems."],
  ["MAINTAIN DISCIPLINE.", "Be ready for practice and matches at the agreed time. Tell your teammates if your plans change."],
  ["RESPECT EVERY PLAYER.", "Treat teammates, opponents, and organisers with respect. Keep harassment, hate, and personal attacks out of the game."],
  ["MAKE CLEAR CALLS.", "Listen to your teammates and make calls they can act on. Give useful feedback and work through disagreements without abuse."],
  ["FOLLOW THE GAME RULES.", "Follow the game and tournament rules. Compete honestly and represent the community responsibly."],
];
const discord = "https://discord.gg/J2ZNqmz6Wa";

export default function EsportsPage() {
  const schema = webPageSchema({ path: "/esports/about", name: "About INFIRALS Esports | INFIRALS", description: String(metadata.description), breadcrumbs: [{ label: "Home", href: "/" }, { label: "Esports", href: "/esports" }, { label: "About INFIRALS Esports", href: "/esports/about" }] });
  return <main id="main" className={`${styles.page} ${esportsDisplay.variable}`} data-header-glass="true">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
    <EsportsHeaderBlend />
    <EsportsHero />
    <EsportsChapterMotion className={styles.chapter}>
      <div className={company.chapterGrid}>
        <AboutNavigation sections={chapters} label="Esports chapters" />
        <div className={company.chapterCopy}>
          <section id="team-search" className={company.storySection} aria-labelledby="team-search-title">
            <p className={company.label}>LOOKING FOR OUR NEXT TEAM</p>
            <h2 id="team-search-title" data-company-reveal>YOUR GAME.<br />OUR NEXT TEAM.</h2>
            <div className={company.prose} data-company-reveal>
              <p>If you play on PC or mobile and want to represent INFIRALS, we would like to hear from you. We are still planning our competitive teams.</p>
              <p>Teams are still in planning. Tell our <KeywordText>community</KeywordText> what you play and the kind of team you want to join.</p>
              <Link href={discord} className={styles.communityLink}><span>I want to play</span><Icon name="arrow" size={24} /></Link>
            </div>
          </section>
          <section id="arenas" className={company.storySection} aria-labelledby="arenas-title">
            <p className={company.label}>TARGET GAMES</p>
            <h2 id="arenas-title" data-company-reveal>PICK YOUR ARENA.</h2>
            <div className={company.prose} data-company-reveal><p>These are the PC and mobile games under consideration for future INFIRALS teams.</p></div>
            <div className={styles.arenas}>{arenas.map(({ platform, games }) => <div key={platform} className={styles.arenaGroup} data-company-reveal>
              <div className={styles.arenaHeading}><h3>{platform}</h3></div>
              <div className={styles.gameRail} role="region" aria-label={`${platform.toLowerCase()} target games`}>
                <ul style={{ "--game-count": games.length } as CSSProperties}>{games.map(([name, logo]) => <li key={name}>
                  <div className={styles.gameLogo}><Image src={`/assets/esports/games/${logo}`} alt={name} width={220} height={96} unoptimized /></div>
                </li>)}</ul>
              </div>
            </div>)}</div>
            <p className={styles.smallNote}>No active INFIRALS rosters are announced for these games. We may consider additional football titles and other competitive games.</p>
          </section>
          <section id="team-rules" className={`${company.storySection} ${styles.rulesSection}`} aria-labelledby="rules-title">
            <h3 id="rules-title" className={company.sectionHeading} data-company-reveal>OUR RULES</h3>
            <p className={company.principleIntro}>Five expectations for the team and community we want to build:</p>
            <ol className={company.principles}>{rules.map(([title, body], index) => <li className={company.principle} key={title} tabIndex={0} data-company-reveal>
              <span className={company.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p>{body}</p>
            </li>)}</ol>
          </section>
        </div>
      </div>
      <section id="join-esports" className={styles.joinSection} aria-labelledby="join-title">
        <h2 id="join-title" data-company-reveal>READY TO PLAY?</h2>
        <p data-company-reveal>Tell us what you play. Come as a player or introduce your team. Start a conversation with the INFIRALS community.</p>
        <Link href={discord} className={styles.communityLink}><span>Let’s talk esports</span><Icon name="arrow" size={26} /></Link>
        <p className={styles.smallNote}>We plan to add a dedicated application form. Recruitment and tryout details are still to be defined.</p>
      </section>
    </EsportsChapterMotion>
  </main>;
}
