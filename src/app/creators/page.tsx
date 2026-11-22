import type { Metadata } from "next";
import { searchPageMetadata } from "@/lib/metadata";
import { CreatorsHero } from "@/components/ui/hero";
import { LogoCloud } from "@/components/ui/logo-cloud-2";
import { AboutNavigation } from "@/components/company/about-navigation";
import { CompanyMotion } from "@/components/company/company-motion";
import { KeywordText } from "@/components/keyword-text";
import { CreatorRoster } from "@/components/creators/creator-roster";
import { CreatorsReveal } from "@/components/creators/creators-ui-motion";
import { AdmitOneTicket } from "@/components/ui/admit-one-ticket";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import company from "@/components/company/company.module.css";
import styles from "./creators.module.css";
import "./header.css";

export const metadata: Metadata = searchPageMetadata("/creators");
const sections = [["vision", "Our vision"], ["what-we-do", "What we do"]];
const principles = [
  ["BRING VOICES TOGETHER.", "Meet creators with similar interests, discuss your work, and get to know people beyond your own audience."],
  ["CREATE TOGETHER.", "We want to help creators find collaborators for streams, videos, and community projects."],
  ["LEARN FROM EACH OTHER.", "Share editing techniques, streaming experience, and honest feedback. Creators should be able to learn from each other at every stage."],
  ["EXPLAIN EACH OFFER.", "Promotion, community events, sponsorships, and paid work are part of our long-term plans. Any opportunity will be announced with its requirements and terms once confirmed."],
  ["PLAN SERVICES FOR CREATORS.", "Our planned xStudios and xSkills platforms would give this community access to creative services and practical learning. Neither platform has launched."],
];

export default function CreatorsPage() {
  const schema = webPageSchema({ path: "/creators", name: String(metadata.title), description: String(metadata.description), breadcrumbs: [{ label: "Home", href: "/" }, { label: "Creators", href: "/creators" }] });
  return <main id="main" className={`${company.page} ${styles.page}`}><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><CompanyMotion forceMotion={false}>
    <CreatorsHero />
    <div className={company.whiteChapter} data-nav-tone="white" data-about-chapter><div className={company.chapterGrid}>
      <AboutNavigation sections={sections} label="Creators sections" />
      <div className={company.chapterCopy}>
        <section id="vision" className={company.storySection}>
          <p className={company.label}>OUR VISION / THE PEOPLE BEHIND THE SCREEN</p>
          <h2 data-company-reveal>MEET SOMEONE<br />TO CREATE WITH.</h2>
          <div className={company.prose} data-company-reveal><p><KeywordText>Some viewers come for Minecraft builds; others follow live matches, walkthroughs or short videos. The creators in our community make different kinds of gaming content, each with their own way of telling a story.</KeywordText></p><p><KeywordText>We are developing a creator network where streamers, storytellers and digital professionals can meet. Share feedback on a video, talk through an idea or find someone to work on a project with.</KeywordText></p><p><KeywordText>Explore the creators below and get to know their work.</KeywordText></p></div>
        </section>
        <section id="what-we-do" className={`${company.storySection} ${styles.lastStory}`}>
          <h3 className={company.sectionHeading} data-company-reveal>WHAT WE DO</h3>
          <p className={company.principleIntro}>Our priorities for the creator network:</p>
          <ol className={company.principles}>{principles.map(([title, body], index) => <li className={company.principle} key={title} tabIndex={0} data-company-reveal><span className={company.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p><KeywordText>{body}</KeywordText></p></li>)}</ol>
        </section>
      </div>
    </div><div className={styles.storyOutro}><p className={company.manifesto} data-company-reveal><KeywordText>Find creators whose work you enjoy, share your own ideas, and start a conversation about making something together.</KeywordText></p></div></div>
    <section className={styles.platforms} data-nav-tone="white" aria-labelledby="platforms-title">
      <CreatorsReveal className={styles.platformContent}><h2 id="platforms-title" className={styles.platformTitle}>Many platforms. <span>One creative community.</span></h2><LogoCloud /></CreatorsReveal>
    </section>
    <CreatorRoster />
    <section id="apply" className={styles.ticketSection} data-nav-tone="dark" aria-labelledby="apply-title"><CreatorsReveal className={styles.ticketIntro}><span>THE INFIRALS CREATOR PROGRAM</span><h2 id="apply-title">TELL US WHAT<br />YOU MAKE.</h2><p><KeywordText>If you create gaming content, introduce yourself to the INFIRALS community. Tell us what you make, share your channel, and meet other creators.</KeywordText></p></CreatorsReveal><AdmitOneTicket /></section>
  </CompanyMotion></main>;
}
