import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";


import { CompanyMotion } from "@/components/company/company-motion";
import { FuturePlatformCards } from "@/components/company/company-cards";
import { BlogCard } from "@/components/blog/blog-card";
import { blogPosts } from "@/content/blog";
import { AboutNavigation } from "@/components/company/about-navigation";
import { TeamCards, TeamCareers } from "@/components/company/team-cards";
import { KeywordText } from "@/components/keyword-text";
import styles from "@/components/company/company.module.css";

export const metadata: Metadata = pageMetadata("About Us", "The INFIRALS vision, mission, first principles, and people. One connected direction for gaming, creativity, and learning.", "/about");
const principles = [
  ["COMMUNITY COMES FIRST.", "The people behind the screen are the reason we build. We want shared spaces where friendship, contribution, and belonging matter."],
  ["EVERY PATH HAS A PLACE.", "Players, creators, competitors, developers, and learners bring different strengths. Our direction makes room for those paths to meet."],
  ["CRAFT GROWS THROUGH PRACTICE.", "Curiosity starts the journey. Showing up, trying again, and applying what we learn turn that curiosity into a skill."],
  ["BUILD SOMETHING TOGETHER.", "A world, a story, a project, or a new idea becomes more meaningful when people combine their time, knowledge, and imagination."],
  ["AMBITION NEEDS HONESTY.", "We can think big while being clear about what exists today. Planned platforms stay labelled as planned until their features and launch details are confirmed."],
];
export default function AboutPage() {
  return <main id="main" className={styles.page} data-company-page><CompanyMotion>
    <section className={styles.hero} data-nav-tone="dark" data-company-hero>
      <p className={styles.heroLead} data-company-reveal>BORN FROM A SHARED PASSION:</p>
      <h1 data-company-reveal>BRING EVERY<br/>GAMER, CREATOR,<br/>AND DREAMER<br/>INTO ONE WORLD.</h1>
    </section>
    <div className={styles.whiteChapter} data-nav-tone="white" data-about-chapter><div className={styles.chapterGrid}>
      <AboutNavigation/>
      <div className={styles.chapterCopy}>
        <section id="vision" className={styles.storySection} data-about-section>
          <p className={styles.label}>OUR VISION / INFINITE SPIRALS</p><h2 data-company-reveal>ALWAYS MOVING.<br/>ALWAYS CONNECTING.</h2>
          <div className={styles.prose} data-company-reveal><p>INFIRALS draws inspiration from Shri Krishna’s Sudarshan Chakra and the idea of infinite spirals—continuous motion, endlessly moving and connecting.</p><p>Gamers move between games, servers, creators, teams, and communities. Our vision is that shared rotation where those different paths meet: a place to play, make friends, create, learn, and build something larger than ourselves.</p><p><KeywordText>One connected ecosystem. More room for your next chapter.</KeywordText></p></div>
        </section>
        <section id="mission" className={styles.storySection} data-about-section>
          <p className={styles.label}>OUR MISSION</p><h2 data-company-reveal>TURN SHARED PASSION<br/>INTO SHARED<br/>POSSIBILITIES.</h2>
          <div className={styles.prose} data-company-reveal><p>Gaming brought us together. Our mission is to help that connection go further through creativity, competition, collaboration, and practical learning.</p><p>We are building toward a community where people can develop their craft, find collaborators, and contribute to India’s gaming, creator, and digital ecosystem. The ambition reaches beyond a single game.</p></div>
          <div id="future-platforms" className={styles.future}><h3 data-company-reveal>OUR NEXT CHAPTERS.</h3><p>Future platforms, still taking shape—for creative work, practical learning, and community merchandise.</p><FuturePlatformCards/></div>
        </section>
        <section id="first-principles" className={styles.storySection} data-about-section>
          <h3 className={styles.sectionHeading} data-company-reveal>FIRST PRINCIPLES</h3><p className={styles.principleIntro}>Five principles guide the community and the direction we are building:</p>
          <ol className={styles.principles}>{principles.map(([title,body],index) => <li className={styles.principle} key={title} tabIndex={0} data-company-reveal><span className={styles.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p>{body}</p></li>)}</ol>
          <div className={styles.prose}><p>INFIRALS began with gaming communities and shared Minecraft worlds. The connections made there became the starting point for a broader ambition.</p><p>Creative work, learning, and competition are different parts of that same story. We want each new chapter to grow from the people who contribute to it, with clear expectations and respect for their time and effort.</p></div>
          <p className={styles.manifesto} data-company-reveal>Your passion can be the start of something bigger. A shared world. A new skill. A creative project. A community that helps you take the next step.</p>
        </section>
        <section id="team" className={`${styles.storySection} ${styles.teamSection}`} data-about-section>
          <h3 className={styles.teamHeading} data-company-reveal>THE TEAM</h3><div className={styles.prose} data-company-reveal><p>Different perspectives. One shared direction. We bring ideas to the table, talk through the details, and shape the next chapter together. Gaming, creativity, and community are where that conversation begins.</p></div><TeamCards/>
        </section>
      </div>
    </div><TeamCareers/></div>
    <section id="latest-updates" className={styles.updates} data-nav-tone="white"><h2 data-company-reveal>LATEST<br/>UPDATES</h2><div className={styles.blogGrid}>{blogPosts.map(post => <BlogCard key={post.slug} post={post} headingLevel={3} showImage={false}/>)}</div></section>
  </CompanyMotion></main>;
}
