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
  ["COMMUNITY COMES FIRST.", "We build for the people who spend time here. Members should feel welcome, be treated with respect, and have their contributions recognised."],
  ["EVERY PATH HAS A PLACE.", "A community needs more than players. Creators, developers, organisers, and learners all have a part to play in what we build."],
  ["CRAFT GROWS THROUGH PRACTICE.", "Skills improve through regular practice and useful feedback. We encourage members to share what they know and learn from each other."],
  ["BUILD SOMETHING TOGETHER.", "Working together lets us take on projects we could not manage alone. Clear communication and respect for each person’s work make that possible."],
  ["AMBITION NEEDS HONESTY.", "We describe our plans honestly. A proposed product is labelled as planned, and launch details are shared only once confirmed."],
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
          <div className={styles.prose} data-company-reveal><p>The name INFIRALS draws inspiration from Shri Krishna’s Sudarshan Chakra and infinite spirals. Their continuous motion reflects the connections we want to create between people and communities.</p><p>Players often move between games, servers, channels, and teams. We want INFIRALS to be a common meeting place, where those connections can lead to friendships, collaborations, and new skills.</p><p><KeywordText>A community connected by gaming, creativity, and learning.</KeywordText></p></div>
        </section>
        <section id="mission" className={styles.storySection} data-about-section>
          <p className={styles.label}>OUR MISSION</p><h2 data-company-reveal>TURN SHARED PASSION<br/>INTO SHARED<br/>POSSIBILITIES.</h2>
          <div className={styles.prose} data-company-reveal><p>Our mission is to help gamers and creators find people to play with, collaborate with, and learn from. Gaming brought the community together; our plans build on those relationships.</p><p>Alongside our gaming community, we are planning esports teams, creative services, and a learning platform. We want these projects to create opportunities for Indian players, creators, and digital professionals.</p></div>
          <div id="future-platforms" className={styles.future}><h3 data-company-reveal>OUR NEXT CHAPTERS.</h3><p>We are planning separate platforms for creative services and practical learning, along with INFIRALS merchandise.</p><FuturePlatformCards/></div>
        </section>
        <section id="first-principles" className={styles.storySection} data-about-section>
          <h3 className={styles.sectionHeading} data-company-reveal>FIRST PRINCIPLES</h3><p className={styles.principleIntro}>These five principles guide how we work and treat one another:</p>
          <ol className={styles.principles}>{principles.map(([title,body],index) => <li className={styles.principle} key={title} tabIndex={0} data-company-reveal><span className={styles.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p>{body}</p></li>)}</ol>
          <div className={styles.prose}><p>INFIRALS grew from Minecraft servers, community events, and the people who kept returning to play together. Those experiences shaped our plans beyond Minecraft.</p><p>As we develop new projects, we want members to understand how they can contribute and what to expect. Their time, work, and feedback should inform the decisions we make.</p></div>
          <p className={styles.manifesto} data-company-reveal>Whether you come to play, create, or learn, we want you to find people you enjoy working with.</p>
        </section>
        <section id="team" className={`${styles.storySection} ${styles.teamSection}`} data-about-section>
          <h3 className={styles.teamHeading} data-company-reveal>THE TEAM</h3><div className={styles.prose} data-company-reveal><p>Meet the founders and managers behind INFIRALS. Together, they guide the community and help plan its projects.</p></div><TeamCards/>
        </section>
      </div>
    </div><TeamCareers/></div>
    <section id="latest-updates" className={styles.updates} data-nav-tone="white"><h2 data-company-reveal>LATEST<br/>UPDATES</h2><div className={styles.blogGrid}>{blogPosts.map(post => <BlogCard key={post.slug} post={post} headingLevel={3} showImage={false}/>)}</div></section>
  </CompanyMotion></main>;
}
