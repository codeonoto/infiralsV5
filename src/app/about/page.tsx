import type { Metadata } from "next";
import { aboutPrimaryImage, founderStructuredData, organizationId, organizationStructuredData, pageMetadata } from "@/lib/metadata";
import { CompanyMotion } from "@/components/company/company-motion";
import { FuturePlatformCards } from "@/components/company/company-cards";
import { AboutNavigation } from "@/components/company/about-navigation";
import { TeamCards, TeamCareers } from "@/components/company/team-cards";
import { KeywordText } from "@/components/keyword-text";
import { absoluteSiteUrl, serializeSchema, webPageSchema } from "@/lib/seo";
import styles from "@/components/company/company.module.css";

const aboutTitle = "Our Team and How Our Minecraft Community Began";
const aboutDescription = "Meet founder Deepanshu Sahu (SBlockGamer) and the INFIRALS team. Read how the community began on Minecraft servers and what the team is working on.";
export const metadata: Metadata = pageMetadata(aboutTitle, aboutDescription, "/about", aboutPrimaryImage);
const principles = [
  ["COMMUNITY COMES FIRST.", "The people who spend time here should feel welcome. Treat members with respect and give them credit for what they contribute."],
  ["EVERY PATH HAS A PLACE.", "You can contribute as a player, creator, developer or organiser. There is room to learn here too."],
  ["CRAFT GROWS THROUGH PRACTICE.", "Skills improve through regular practice and useful feedback. We encourage members to share what they know and learn from each other."],
  ["BUILD SOMETHING TOGETHER.", "We can take on bigger projects when we work together. Keep each other informed and respect the time and work each person puts in."],
  ["AMBITION NEEDS HONESTY.", "Say when a product is still planned. Share launch details only when they are confirmed."],
];
export default function AboutPage() {
  const [page, breadcrumbs] = webPageSchema({ path: "/about", name: `${aboutTitle} | INFIRALS`, description: aboutDescription, breadcrumbs: [{ label: "Home", href: "/" }, { label: "About Us", href: "/about" }] });
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...page,
        "@type": "AboutPage",
        mainEntity: { "@id": organizationId },
        primaryImageOfPage: { "@type": "ImageObject", url: absoluteSiteUrl(aboutPrimaryImage.url) },
      },
      organizationStructuredData,
      founderStructuredData,
      breadcrumbs,
    ],
  };
  return <main id="main" className={styles.page} data-company-page><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><CompanyMotion>
    <section className={styles.hero} data-nav-tone="dark" data-company-hero>
      <p className={styles.heroLead} data-company-reveal>BORN FROM A SHARED PASSION:</p>
      <h1 data-company-reveal>BRING EVERY<br/>GAMER, CREATOR,<br/>AND DREAMER<br/>INTO ONE WORLD.</h1>
    </section>
    <div className={styles.whiteChapter} data-nav-tone="white" data-about-chapter><div className={styles.chapterGrid}>
      <AboutNavigation/>
      <div className={styles.chapterCopy}>
        <section id="vision" className={styles.storySection} data-about-section>
          <p className={styles.label}>OUR VISION / INFINITE SPIRALS</p><h2 data-company-reveal>ALWAYS MOVING.<br/>ALWAYS CONNECTING.</h2>
          <div className={styles.prose} data-company-reveal><p>The name INFIRALS draws inspiration from Shri Krishna’s Sudarshan Chakra and infinite spirals. Their continuous motion reflects the connections we want to create between people and communities.</p><p>Players move between games and servers, follow new channels and join different teams. We want INFIRALS to be somewhere they can stay in touch, make friends and find people to work or learn with.</p><p><KeywordText>Gaming brought us together. We want those friendships to carry into creative work and learning too.</KeywordText></p></div>
        </section>
        <section id="mission" className={styles.storySection} data-about-section>
          <p className={styles.label}>OUR MISSION</p><h2 data-company-reveal>FIND PEOPLE TO PLAY,<br/>WORK AND<br/>LEARN WITH.</h2>
          <div className={styles.prose} data-company-reveal><p>We want gamers and creators to find teammates, collaborators and people they can learn from. The relationships formed through gaming are the starting point for our plans.</p><p>We are planning esports teams and creative services to create opportunities for Indian players and creators. xSkill is open for students looking for CBSE and computer science resources.</p></div>
          <div id="future-platforms" className={styles.future}><h3 data-company-reveal>OUR PLATFORMS.</h3><p>You can study with xSkill today. We are planning xStudio for creative services and a Store for INFIRALS merchandise.</p><FuturePlatformCards/></div>
        </section>
        <section id="first-principles" className={styles.storySection} data-about-section>
          <h3 className={styles.sectionHeading} data-company-reveal>FIRST PRINCIPLES</h3><p className={styles.principleIntro}>These five principles guide how we work and treat one another:</p>
          <ol className={styles.principles}>{principles.map(([title,body],index) => <li className={styles.principle} key={title} tabIndex={0} data-company-reveal><span className={styles.number} aria-hidden="true">0{index + 1}</span><h4>{title}</h4><p>{body}</p></li>)}</ol>
          <div className={styles.prose}><p>INFIRALS grew from Minecraft servers, community events, and the people who kept returning to play together. Those experiences shaped our plans beyond Minecraft.</p><p>As we develop new projects, we will explain how members can contribute and what they can expect. Their work, time and feedback should help us decide what to do next.</p></div>
          <p className={styles.manifesto} data-company-reveal>Whether you come to play, create, or learn, we want you to find people you enjoy working with.</p>
        </section>
        <section id="team" className={`${styles.storySection} ${styles.teamSection}`} data-about-section>
          <h3 className={styles.teamHeading} data-company-reveal>THE TEAM</h3><div className={styles.prose} data-company-reveal><p>Meet the founders and managers behind INFIRALS. Together, they guide the community and help plan its projects.</p></div><TeamCards/>
        </section>
      </div>
    </div><TeamCareers/></div>
  </CompanyMotion></main>;
}
