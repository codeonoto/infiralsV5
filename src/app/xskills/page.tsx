import Image from "next/image";
import { Caveat } from "next/font/google";
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  BracketsCurlyIcon,
  FileTextIcon,
  PencilSimpleIcon,
  SparkleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { xSkillSearch } from "@/content/search";
import { xSkillLaunchPath, xSkillUrl } from "@/content/site";
import { searchPageMetadata } from "@/lib/metadata";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import pageDesign from "@/components/ui/page-design.module.css";
import { LaunchMotion } from "./launch-motion";
import { StudyExplorer } from "./study-explorer";
import { assetPath, studyUrls } from "./study-links";
import styles from "./launch.module.css";

const handwriting = Caveat({ subsets: ["latin"], variable: "--xskill-hand", display: "swap", preload: false });

export const metadata = searchPageMetadata(xSkillLaunchPath);

const resources = [
  {
    label: "Reference books",
    description: "Find NCERT books, board problem books and computer science references.",
    href: studyUrls.books,
    Icon: BookOpenIcon,
  },
  {
    label: "Previous year questions",
    description: "See what past papers asked before you plan your revision.",
    href: studyUrls.papers,
    Icon: FileTextIcon,
  },
  {
    label: "Practice room",
    description: "Work through a dedicated set of questions after revising a topic.",
    href: studyUrls.practice,
    Icon: PencilSimpleIcon,
  },
];

export default function XSkillLaunchPage() {
  const schema = webPageSchema({
    path: xSkillLaunchPath,
    name: `${xSkillSearch.title} | INFIRALS`,
    description: xSkillSearch.description,
    breadcrumbs: [{ label: "Home", href: "/" }, { label: "xSkill", href: xSkillLaunchPath }],
  });

  return (
    <main id="main" className={`${pageDesign.page} ${handwriting.variable} ${styles.page}`} data-nav-tone="white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
      <LaunchMotion>
        <header className={styles.masthead} data-launch-masthead>
          <nav className={`${styles.frame} ${styles.pageIndex}`} aria-label="On this page">
            <a className={styles.edition} href={xSkillUrl}>
              <Image src={`${assetPath}/xskill-mark.webp`} alt="" width={176} height={96} sizes="32px" />
              xSkill by INFIRALS
            </a>
            <div className={styles.indexLinks}>
              <a href="#study-library">Study library <ArrowDownIcon size={13} aria-hidden="true" /></a>
              <a href="#study-tools">Practice tools <ArrowDownIcon size={13} aria-hidden="true" /></a>
            </div>
          </nav>

          <div className={`${styles.frame} ${styles.hero}`}>
            <div className={styles.heroCopy}>
              <p className={styles.status}><span aria-hidden="true" /> xSkill is live</p>
              <div className={styles.stamp} data-launch-stamp>
                <h1 className={styles.wordmark}>xSkill</h1>
              </div>
              <p className={styles.heroHeadline}>
                Free notes for CBSE<br className={styles.heroBreak} /> and <span className={styles.marked}>computer science<span data-launch-underline aria-hidden="true" /></span>
              </p>
              <p className={styles.heroDescription}>Pick a chapter or try your first program. You can read the notes without signing in.</p>
              <div className={styles.actions}>
                <a className={styles.primaryLink} href={xSkillUrl}>
                  Open xSkill <ArrowUpRightIcon size={21} weight="bold" aria-hidden="true" />
                </a>
                <a className={styles.textLink} href="#study-library">
                  Browse subjects <ArrowDownIcon size={17} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className={styles.heroLeft} data-launch-drift>
              <div className={styles.printStack} data-launch-print>
                <a className={styles.notePrint} href={studyUrls.cbse11} aria-label="Open Class 11 notes on xSkill">
                  <Image src={`${assetPath}/cbse-library.webp`} alt="" width={1000} height={550} sizes="(max-width: 700px) 162px, 320px" loading="eager" />
                  <span>Class 11 notes <ArrowUpRightIcon size={15} aria-hidden="true" /></span>
                </a>
                <span className={styles.schoolTag} aria-hidden="true">School notes</span>
              </div>
            </div>

            <div className={styles.heroRight} data-launch-drift>
              <div className={styles.printStack} data-launch-print>
                <div className={styles.teddyPrint} aria-hidden="true">
                  <Image src="/assets/platforms/xskills-teddy.webp" alt="" width={800} height={1200} sizes="(max-width: 700px) 100px, 205px" />
                </div>
                <a className={styles.codeTag} href={studyUrls.programming}>
                  <BracketsCurlyIcon size={19} weight="bold" aria-hidden="true" /> Coding notes <ArrowUpRightIcon size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <nav className={`${styles.frame} ${styles.quickIndex}`} aria-label="CBSE class shortcuts">
            <span>Jump to CBSE notes</span>
            <div className={styles.quickLinks}>
              <a href={studyUrls.cbse8}>Class 8 <ArrowUpRightIcon size={14} aria-hidden="true" /></a>
              <a href={studyUrls.cbse11}>Class 11 <ArrowUpRightIcon size={14} aria-hidden="true" /></a>
              <a href={studyUrls.cbse12}>Class 12 <ArrowUpRightIcon size={14} aria-hidden="true" /></a>
            </div>
          </nav>
        </header>

        <section id="study-library" className={styles.library} aria-labelledby="study-library-heading">
          <div className={styles.frame}>
            <div className={styles.sectionHeading} data-launch-reveal>
              <h2 id="study-library-heading" className={styles.sectionTitle}>Pick your<br />next chapter</h2>
              <p>Choose a class for CBSE chapter notes, or pick a language and learn by running small programs.</p>
            </div>
            <StudyExplorer />
          </div>
        </section>

        <section id="study-tools" className={styles.resources} aria-labelledby="study-tools-heading">
          <div className={styles.frame}>
            <div className={styles.sectionHeading} data-launch-reveal>
              <h2 id="study-tools-heading" className={styles.sectionTitle}>Put it<br />into practice</h2>
              <p>Keep a reference nearby, try a past paper and work on the questions you find difficult.</p>
            </div>
            <ul className={styles.resourcesList} data-launch-reveal>
              {resources.map(({ label, description, href, Icon }) => (
                <li key={label}>
                  <a href={href}>
                    <span className={styles.resourceIcons}>
                      <Icon size={27} weight="duotone" aria-hidden="true" />
                      <ArrowUpRightIcon size={21} weight="bold" aria-hidden="true" />
                    </span>
                    <h3>{label}</h3>
                    <p>{description}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.closing} aria-labelledby="closing-heading">
          <div className={`${styles.frame} ${styles.closingInner}`}>
            <div data-launch-reveal>
              <h2 className={styles.sectionTitle} id="closing-heading">Your next<br />study session</h2>
              <a className={styles.primaryLink} href={xSkillUrl}>
                Open xSkill <ArrowUpRightIcon size={21} weight="bold" aria-hidden="true" />
              </a>
            </div>
            <div className={styles.closingPrint} aria-hidden="true" data-launch-reveal>
              <SparkleIcon size={37} className={styles.closingStar} />
              <Image src={`${assetPath}/xskill-mark.webp`} alt="" width={176} height={96} sizes="180px" />
              <span>{new URL(xSkillUrl).hostname}</span>
            </div>
          </div>
        </section>
      </LaunchMotion>
    </main>
  );
}
