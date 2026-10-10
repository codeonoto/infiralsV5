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
import company from "@/components/company/company.module.css";
import styles from "./esports.module.css";
import { esportsDisplay } from "./fonts";

export const metadata: Metadata = pageMetadata("Esports", "Discover the competitive ambition behind INFIRALS Esports. Target games, team values, and a community conversation for players and squads. Teams are in planning.", "/esports");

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
  ["MAINTAIN DISCIPLINE.", "Respect agreed timings. Be prepared for practice and matches, and let your teammates know when plans change."],
  ["RESPECT EVERY PLAYER.", "Treat teammates, opponents, and organisers with respect. Keep harassment, hate, and personal attacks out of the game."],
  ["COMMUNICATE CLEARLY.", "Listen, make useful calls, and give constructive feedback. Work through disagreements without turning them into abuse."],
  ["FOLLOW THE GAME RULES.", "Follow the game and tournament rules. Compete honestly and represent the community responsibly."],
];
const discord = "https://discord.gg/J2ZNqmz6Wa";

export default function EsportsPage() {
  return <main id="main" className={`${styles.page} ${esportsDisplay.variable}`} data-header-glass="true">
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
              <p>Solo player or already a squad? We’re looking for players and teams to help shape the competitive future of INFIRALS across PC and mobile games.</p>
              <p>Our esports teams are in planning. If you want to play, bring your interest to the <KeywordText>community</KeywordText> while we build the next chapter.</p>
              <Link href={discord} className={styles.communityLink}><span>I want to play</span><Icon name="arrow" size={24} /></Link>
            </div>
          </section>
          <section id="arenas" className={company.storySection} aria-labelledby="arenas-title">
            <p className={company.label}>TARGET GAMES</p>
            <h2 id="arenas-title" data-company-reveal>PICK YOUR ARENA.</h2>
            <div className={company.prose} data-company-reveal><p>Different games. One competitive ambition. These are the games we’re building toward.</p></div>
            <div className={styles.arenas}>{arenas.map(({ platform, games }) => <div key={platform} className={styles.arenaGroup} data-company-reveal>
              <div className={styles.arenaHeading}><h3>{platform}</h3></div>
              <div className={styles.gameRail} role="region" aria-label={`${platform.toLowerCase()} target games`}>
                <ul style={{ "--game-count": games.length } as CSSProperties}>{games.map(([name, logo]) => <li key={name}>
                  <div className={styles.gameLogo}><Image src={`/assets/esports/games/${logo}`} alt={name} width={220} height={96} unoptimized /></div>
                </li>)}</ul>
              </div>
            </div>)}</div>
            <p className={styles.smallNote}>Target games, rather than active INFIRALS rosters. Our scope can grow, including additional football titles and other competitive games.</p>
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
        <p className={styles.smallNote}>A dedicated application experience is planned. Formal recruitment and tryout details are still to be defined.</p>
      </section>
    </EsportsChapterMotion>
  </main>;
}
