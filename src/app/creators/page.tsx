import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CreatorsHero } from "@/components/ui/hero";
import { LogoCloud } from "@/components/ui/logo-cloud-2";
import { AboutNavigation } from "@/components/company/about-navigation";
import { CompanyMotion } from "@/components/company/company-motion";
import { KeywordText } from "@/components/keyword-text";
import { CreatorRoster } from "@/components/creators/creator-roster";
import { AdmitOneTicket } from "@/components/ui/admit-one-ticket";
import company from "@/components/company/company.module.css";
import styles from "./creators.module.css";
import "./header.css";

export const metadata: Metadata = pageMetadata("Creators", "Meet the voices behind INFIRALS. Explore our creator vision, discover creators, and connect with the community.", "/creators");
const sections = [["vision", "Our vision"], ["what-we-do", "What we do"]];
const principles = [
  ["BRING VOICES TOGETHER.", "Meet people who care about the same games, stories, and ideas. Our community is a place to exchange perspectives and start conversations beyond your own channel."],
  ["MAKE ROOM FOR COLLABORATION.", "We want to make it easier for creators to find each other, explore shared projects, and turn a good conversation into something worth making together."],
  ["PUT YOUR CRAFT FIRST.", "Streaming, storytelling, editing, and design each take practice. Sharing what we learn and supporting one another is part of the creator culture we want to build."],
  ["BUILD TOWARD OPPORTUNITY.", "Our longer-term vision includes promotion, community events, sponsorships, and paid creative opportunities. These are planned directions; individual opportunities and terms will be shared when confirmed."],
  ["CONNECT IDEAS WITH TALENT.", "The future xStudios and xSkills platforms aim to connect creative services and practical learning with this community. Both are planned products, with launch details still to come."],
];

export default function CreatorsPage() {
  return <main id="main" className={`${company.page} ${styles.page}`}><CompanyMotion forceMotion={false}>
    <CreatorsHero />
    <div className={company.whiteChapter} data-nav-tone="white" data-about-chapter><div className={company.chapterGrid}>
      <AboutNavigation sections={sections} label="Creators sections" />
      <div className={company.chapterCopy}>
        <section id="vision" className={company.storySection}>
          <p className={company.label}>OUR VISION / THE PEOPLE BEHIND THE SCREEN</p>
          <h2 data-company-reveal>YOUR VOICE.<br />MORE POSSIBILITIES.</h2>
          <div className={company.prose} data-company-reveal><p><KeywordText>Every creator brings a different way of seeing the world. A stream that feels like hanging out with friends. A story that makes someone stay. A moment that becomes a shared memory.</KeywordText></p><p><KeywordText>INFIRALS is building a creator network around those voices. Our ambition is to connect storytellers, streamers, and digital talent with a community where they can exchange ideas, find collaborators, and grow their craft together.</KeywordText></p><p><KeywordText>It starts with people together. Your creativity gives the next chapter its shape.</KeywordText></p></div>
        </section>
        <section id="what-we-do" className={`${company.storySection} ${styles.lastStory}`}>
          <h3 className={company.sectionHeading} data-company-reveal>WHAT WE DO</h3>
          <p className={company.principleIntro}>The direction we are building for creators:</p>
          <ol className={company.principles}>{principles.map(([title, body], index) => <li className={company.principle} key={title} tabIndex={0} data-company-reveal><span className={company.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p><KeywordText>{body}</KeywordText></p></li>)}</ol>
        </section>
      </div>
    </div><div className={styles.storyOutro}><p className={company.manifesto} data-company-reveal><KeywordText>Different voices. Shared ambition. A place to make your own story, with people who want to see what you create next.</KeywordText></p></div></div>
    <section className={styles.platforms} data-nav-tone="white" aria-labelledby="platforms-title">
      <div className={styles.platformContent}><h2 id="platforms-title" className={styles.platformTitle}>Many platforms. <span>One creative community.</span></h2><LogoCloud /></div>
    </section>
    <CreatorRoster />
    <section id="apply" className={styles.ticketSection} data-nav-tone="dark" aria-labelledby="apply-title"><div className={styles.ticketIntro}><span>THE INFIRALS CREATOR PROGRAM</span><h2 id="apply-title">MAKE YOUR VOICE<br />PART OF OUR WORLD.</h2><p><KeywordText>Your next story starts with the people you create alongside. Bring your curiosity, your craft, and the ideas you cannot wait to share. Connect with a community built around gaming and creativity.</KeywordText></p></div><AdmitOneTicket /></section>
  </CompanyMotion></main>;
}
