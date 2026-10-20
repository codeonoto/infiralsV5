import { ArrowDownRight, LockKey, ImageSquare, FilmStrip, Globe, Cube, PenNib } from "@phosphor-icons/react/dist/ssr";
import styles from "./xstudio-details.module.css";
import { XstudioSidebar } from "./xstudio-sidebar";
import { KeywordText } from "@/components/keyword-text";

const services = [
  { title: "Thumbnail design", detail: "Thumbnails for videos, channels and your next upload.", icon: ImageSquare, note: "The first impression" },
  { title: "Video editing", detail: "Editing, motion graphics and sound design for creator content.", icon: FilmStrip, note: "From footage to story" },
  { title: "Website design", detail: "Landing pages and portfolios for your digital presence.", icon: Globe, note: "Your corner of the internet" },
  { title: "Minecraft servers", detail: "Server setup, plugins, permissions and custom configurations.", icon: Cube, note: "A place to play" },
  { title: "Graphic design", detail: "Logos, brand assets and graphics for social media.", icon: PenNib, note: "Make it yours" },
];

export function XstudioDetails() {
  return (
    <div className={styles.details} data-about-chapter data-xstudio-chapter data-nav-tone="white">
      <div className={styles.chapterGrid}>
      <XstudioSidebar />
      <div className={styles.chapterCopy}>
      <section className={styles.intro} id="studio-idea" aria-labelledby="studio-idea-title">
        <div className={styles.sectionLabel}><span>01 / THE IDEA</span><span className={styles.tag}>PLANNED PLATFORM</span></div>
        <div className={styles.introGrid}>
          <h2 id="studio-idea-title" data-company-reveal>Ideas meet<br /><span className="marker-keyword" data-marker-color="green" data-marker-kind="underline">talent.</span></h2>
          <div className={styles.introCopy} data-company-reveal>
            <p>Creative projects need a clear brief and the right skills.</p>
            <p><KeywordText>xStudio is our planned marketplace for creative and technical freelance services, with a focus on gamers, creators, and communities.</KeywordText></p>
            <a href="#studio-services"><span>Explore the direction</span><ArrowDownRight size={22} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section className={styles.services} id="studio-services" aria-labelledby="studio-services-title">
        <div className={styles.sectionLabel}><span>02 / THE CREATIVE TOOLKIT</span><span className={styles.tag}>COMING SOON</span></div>
        <div className={styles.servicesHeading}>
          <h2 id="studio-services-title" data-company-reveal>What could<br />we make?</h2>
          <p data-company-reveal>The xStudio concept covers these five service areas. The final offering is still to be confirmed.</p>
        </div>
        <ol className={styles.serviceList}>
          {services.map(({ title, detail, icon: ServiceIcon, note }, index) => (
            <li key={title} data-company-reveal>
              <span className={styles.number}>0{index + 1}</span>
              <ServiceIcon className={styles.serviceIcon} size={30} weight="light" aria-hidden="true" />
              <h3>{title}</h3>
              <p>{detail}</p>
              <span className={styles.serviceNote}>{note}</span>
            </li>
          ))}
        </ol>
      </section>
      </div>
      </div>
      <section className={styles.people} id="studio-people" aria-labelledby="studio-people-title">
        <div className={styles.sectionLabel}><span>03 / BOTH SIDES OF THE BRIEF</span><span className={styles.handwritten}>let’s make it happen.</span></div>
        <h2 id="studio-people-title" data-company-reveal>Got an idea?<br />Got the skills?</h2>
        <div className={styles.audiences}>
          <article data-company-reveal tabIndex={0}><span className={styles.audienceLabel}>FOR CREATORS & COMMUNITIES</span><h3>A project in mind.</h3><p><KeywordText>We plan to help you find editors, designers, and developers for your content, brand, or community.</KeywordText></p></article>
          <article data-company-reveal tabIndex={0}><span className={styles.audienceLabel}>FOR FREELANCERS & FRESH TALENT</span><h3>A skill to share.</h3><p>We plan to give <span className="marker-keyword" data-marker-color="yellow" data-marker-kind="highlight">digital talent</span> a place to show their work and connect with potential clients.</p></article>
        </div>
        <div className={styles.nextChapter} data-company-reveal>
          <p>xStudio is coming as a separate platform. Hiring and service bookings are not open yet.</p>
          <button type="button" disabled><LockKey size={24} aria-hidden="true" />Coming Soon</button>
        </div>
      </section>
    </div>
  );
}
