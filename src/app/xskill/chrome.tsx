import Link from "next/link";
import { ArrowUpIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { BrandLogo } from "@/components/brand-logo";
import { discordUrl, officialProfiles } from "@/content/site";
import { DiscordLogoIcon, InstagramLogoIcon, YoutubeLogoIcon } from "@/components/brand-icons";
import { studyUrls, xSkillUrl } from "./study-links";
import styles from "./launch.module.css";

const infiralsLinks = [
  { href: "/realms", label: "Realms" },
  { href: "/esports", label: "Esports" },
  { href: "/creators", label: "Creators" },
  { href: "/xstudios", label: "xStudio" },
  { href: "/about", label: "About INFIRALS" },
];

const openPillarLinks = [
  { href: studyUrls.notes, label: "Study Notes" },
  { href: studyUrls.practice, label: "Practice Arena" },
  { href: studyUrls.papers, label: "Official PYQs" },
  { href: studyUrls.books, label: "Curated Books" },
  { href: studyUrls.studio, label: "Study Studio" },
];

const pageSectionLinks = [
  { href: "#pillars", label: "Four open pillars" },
  { href: "#why-xskill", label: "Study Studio" },
  { href: "#study-craft", label: "Stationery craft" },
  { href: "#no-list", label: "No-list & sticky notes" },
  { href: "#faq", label: "Questions" },
];

const socials = [
  { href: discordUrl, label: "INFIRALS on Discord", Icon: DiscordLogoIcon },
  { href: officialProfiles.youtube, label: "INFIRALS on YouTube", Icon: YoutubeLogoIcon },
  { href: officialProfiles.instagram, label: "INFIRALS on Instagram", Icon: InstagramLogoIcon },
];

export function DualArrow({ size = 15 }: { size?: number }) {
  return (
    <span className={styles.dualArrow} aria-hidden="true">
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowPrimary} />
      <ArrowUpRightIcon size={size} weight="bold" className={styles.arrowClone} />
    </span>
  );
}

/** Perk-inspired two-layer scroll-up curtain reveal footer crafted for /xskill */
export function XSkillFooter() {
  return (
    <footer className={styles.perkFooterRoot} id="site-footer" data-nav-tone="black">
      {/* UPPER DEEP-CURVED CURTAIN: Scrolls UP cleanly to unveil the elevated sticky INFIRALS floor underneath */}
      <div className={styles.perkFooterCurtain}>
        <div className={styles.perkFooterInner}>
          {/* Top Utility Strip */}
          <div className={styles.perkFooterUtility}>
            <div className={styles.perkFooterUtilityLeft}>
              <span className={styles.perkFooterReadyLabel}>Ready to study?</span>
              <a
                className={styles.perkFooterTopPill}
                href={xSkillUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>Open xSkill</span>
                <DualArrow size={14} />
              </a>
              <a
                className={styles.perkFooterTopLink}
                href={studyUrls.about}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>About xSkill</span>
                <DualArrow size={14} />
              </a>
            </div>

            <div className={styles.perkFooterUtilityRight}>
              <div className={styles.perkFooterSocials}>
                {socials.map(({ href, label, Icon }) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                    <Icon size={17} />
                  </a>
                ))}
              </div>
              <a className={styles.perkFooterBackTop} href="#top">
                <span>Back to top</span>
                <ArrowUpIcon size={14} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Clean 4-Column Directory */}
          <div className={styles.perkFooterCols}>
            <div className={styles.perkFooterCol}>
              <h3>Open Pillars</h3>
              {openPillarLinks.map(link => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{link.label}</span>
                  <DualArrow size={13} />
                </a>
              ))}
            </div>

            <div className={styles.perkFooterCol}>
              <h3>On this page</h3>
              {pageSectionLinks.map(link => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
            </div>

            <div className={styles.perkFooterCol}>
              <h3>Explore INFIRALS</h3>
              {infiralsLinks.map(link => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </div>

            <div className={styles.perkFooterCol}>
              <h3>Community</h3>
              <a href={discordUrl} target="_blank" rel="noopener noreferrer">
                <span>Join Discord</span>
                <DualArrow size={13} />
              </a>
              <a href={officialProfiles.youtube} target="_blank" rel="noopener noreferrer">
                <span>YouTube</span>
                <DualArrow size={13} />
              </a>
              <a href={officialProfiles.instagram} target="_blank" rel="noopener noreferrer">
                <span>Instagram</span>
                <DualArrow size={13} />
              </a>
            </div>
          </div>
        </div>

        {/* Single Full-Width Display Banner right above the sculptural deep bottom curve */}
        <div className={styles.perkFooterBannerWrap} aria-hidden="true">
          <p className={styles.perkFooterBannerText}>
            Open education. Study at your pace<span className={styles.perkFooterBang}>!</span>
          </p>
        </div>
      </div>

      {/* LOWER STICKY REVEAL FLOOR: Elevated INFIRALS editorial brand plate uncovered as curtain rises */}
      <div className={styles.perkFooterStickyFloor}>
        <div className={styles.perkFooterFloorInner}>
          <div className={styles.perkFooterFloorTop}>
            <div className={styles.perkFooterBrandCol}>
              <div className={styles.perkFooterBrandRow}>
                <Link className={styles.perkFooterBrandLink} href="/">
                  <BrandLogo decorative inline />
                  <span>INFIRALS</span>
                </Link>
                <span className={styles.perkFooterFloorBadge}>xSkill · Open Learning</span>
              </div>
              <p className={styles.perkFooterFloorCopy}>
                Open study notes, timed OMR mocks, verified past papers, and curated textbooks built for calm daily study.
              </p>
            </div>

            <nav className={styles.perkFooterFloorQuickNav} aria-label="INFIRALS ecosystem">
              <Link href="/">Home</Link>
              <Link href="/realms">Realms</Link>
              <Link href="/esports">Esports</Link>
              <Link href="/creators">Creators</Link>
              <Link href="/store">Store</Link>
            </nav>
          </div>

          <div className={styles.perkFooterFloorMeta}>
            <p className={styles.perkFooterCopyright}>
              &copy; {new Date().getFullYear()} INFIRALS. All public study shelves open without a login wall.
            </p>
            <nav className={styles.perkFooterLegalNav} aria-label="Legal">
              <Link href="/terms">Terms of Service</Link>
              <Link href="/privacy">Privacy &amp; Cookie Policy</Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
