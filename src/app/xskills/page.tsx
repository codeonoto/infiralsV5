import Image from "next/image";
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  BookmarkSimpleIcon,
  BracketsCurlyIcon,
  FileTextIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { xSkillSearch } from "@/content/search";
import { xSkillLaunchPath, xSkillUrl } from "@/content/site";
import { searchPageMetadata } from "@/lib/metadata";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import pageDesign from "@/components/ui/page-design.module.css";
import styles from "./launch.module.css";

export const metadata = searchPageMetadata(xSkillLaunchPath);

const assetPath = "/assets/xskill-launch";
const studyLinks = {
  cbse8: new URL("notes?category=cbse-8", xSkillUrl).href,
  cbse11: new URL("notes?category=cbse-11", xSkillUrl).href,
  cbse12: new URL("notes?category=cbse-12", xSkillUrl).href,
  programming: new URL("notes?category=beginner", xSkillUrl).href,
  cNotes: new URL("notes/c-for-beginners", xSkillUrl).href,
  books: new URL("books", xSkillUrl).href,
  papers: new URL("pyq", xSkillUrl).href,
  practice: new URL("practice", xSkillUrl).href,
};

export default function XSkillLaunchPage() {
  const schema = webPageSchema({
    path: xSkillLaunchPath,
    name: `${xSkillSearch.title} | INFIRALS`,
    description: xSkillSearch.description,
    breadcrumbs: [{ label: "Home", href: "/" }, { label: "xSkill", href: xSkillLaunchPath }],
  });

  return (
    <main id="main" className={`${pageDesign.page} ${styles.page}`} data-nav-tone="white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
      <div className={styles.notebook}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.status}><span aria-hidden="true" />Now live from INFIRALS</p>
            <h1 className={styles.wordmark}>xSkill</h1>
            <p className={styles.headline}>Free study notes for CBSE and computer science.</p>
            <p className={styles.intro}>
              Pick a chapter, read the notes, or try your first program. You can start without signing in.
            </p>
            <div className={styles.actions}>
              <a className={styles.primaryLink} href={xSkillUrl}>
                Open xSkill <ArrowUpRightIcon size={19} weight="bold" aria-hidden="true" />
              </a>
              <a className={styles.inlineLink} href="#study-library">
                Browse subjects <ArrowDownIcon size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <aside className={styles.note} aria-label="Quick links to study notes">
            <p><BookmarkSimpleIcon size={19} weight="duotone" aria-hidden="true" /> Study list</p>
            <a href={studyLinks.cbse11}>CBSE notes <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
            <a href={studyLinks.programming}>Programming <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
          </aside>
          <div className={styles.teddyPrint} aria-hidden="true">
            <Image src="/assets/platforms/xskills-teddy.webp" alt="" width={800} height={1200} sizes="(max-width: 700px) 120px, 185px" preload />
          </div>
        </header>

        <section id="study-library" className={styles.library} aria-labelledby="study-library-heading">
          <div className={styles.sectionHeading}>
            <h2 id="study-library-heading">Pick what to study</h2>
            <p>Choose your class or programming language and go straight to the notes.</p>
          </div>
          <article className={`${styles.feature} ${styles.cbse}`}>
            <div className={styles.featureCopy}>
              <div className={styles.sectionTab}><BookOpenIcon size={19} weight="bold" aria-hidden="true" /> School notes</div>
              <h3>CBSE chapter notes</h3>
              <p>Revise Class 8 maths and science, or open Class 11 and 12 notes for physics, chemistry, maths and biology.</p>
              <div className={styles.classLinks} aria-label="Browse CBSE notes by class">
                <a href={studyLinks.cbse8}>Class 8 <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
                <a href={studyLinks.cbse11}>Class 11 <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
                <a href={studyLinks.cbse12}>Class 12 <ArrowUpRightIcon size={15} aria-hidden="true" /></a>
              </div>
            </div>
            <figure className={styles.preview}>
              <Image src={`${assetPath}/cbse-library.webp`} alt="xSkill's Class 11 notes library with subject filters and study materials" width={1000} height={550} sizes="(max-width: 760px) 90vw, (max-width: 1200px) 50vw, 540px" />
            </figure>
          </article>
          <article className={`${styles.feature} ${styles.programming}`}>
            <div className={styles.featureCopy}>
              <div className={styles.sectionTab}><BracketsCurlyIcon size={19} weight="bold" aria-hidden="true" /> Computer science</div>
              <h3>Programming notes</h3>
              <p>Start with short examples in C, C++, Java, JavaScript, Python or SQL. Read a lesson, then run the code yourself.</p>
              <a className={styles.featureLink} href={studyLinks.programming}>
                Browse programming notes <ArrowUpRightIcon size={17} aria-hidden="true" />
              </a>
            </div>
            <a className={styles.preview} href={studyLinks.cNotes} aria-label="Open C for Beginners on xSkill">
              <Image src={`${assetPath}/programming-notes.webp`} alt="The C for Beginners course outline on xSkill" width={1000} height={550} sizes="(max-width: 760px) 90vw, (max-width: 1200px) 50vw, 540px" />
            </a>
          </article>
        </section>

        <section className={styles.resources} aria-labelledby="resources-heading">
          <h2 id="resources-heading">More ways to revise</h2>
          <ul className={styles.resourcesList}>
            <li><a href={studyLinks.books}><BookOpenIcon size={22} aria-hidden="true" /> Reference books <ArrowUpRightIcon size={16} aria-hidden="true" /></a></li>
            <li><a href={studyLinks.papers}><FileTextIcon size={22} aria-hidden="true" /> Previous year questions <ArrowUpRightIcon size={16} aria-hidden="true" /></a></li>
            <li><a href={studyLinks.practice}><PencilSimpleIcon size={22} aria-hidden="true" /> Practice room <ArrowUpRightIcon size={16} aria-hidden="true" /></a></li>
          </ul>
        </section>

        <section className={styles.closing} aria-labelledby="closing-heading">
          <Image src={`${assetPath}/xskill-mark.webp`} alt="" width={176} height={96} className={styles.brandMark} />
          <h2 id="closing-heading">Ready to start studying?</h2>
          <a className={styles.primaryLink} href={xSkillUrl}>
            Open xSkill <ArrowUpRightIcon size={19} weight="bold" aria-hidden="true" />
          </a>
        </section>
      </div>
    </main>
  );
}
