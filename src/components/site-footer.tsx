"use client";
import { Instrument_Serif } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEventHandler, type ReactNode } from "react";
import { ArrowUpIcon, ArrowUpRightIcon, CaretDownIcon, SparkleIcon } from "@phosphor-icons/react";
import {
  ClaudeLogoIcon,
  DiscordLogoIcon,
  GoogleLogoIcon,
  GrokLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  OpenAiLogoIcon,
  PerplexityLogoIcon,
  YoutubeLogoIcon,
} from "@/components/brand-icons";
import { discordUrl, officialProfiles, xSkillLaunchPath, xSkillUrl } from "@/content/site";
import type { ContentNavigation } from "@/lib/content/types";
import { contentNavigationLinks } from "@/lib/content/discovery";
import { BrandLogo } from "./brand-logo";
import { isAdminWorkspacePath, isPublicEsportsWorkspacePath } from "@/lib/esports/shell";
import s from "./site-footer.module.css";
import editorial from "./site-footer-editorial.module.css";

const footerDisplay = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-footer-display",
  display: "swap",
  preload: false,
});

const footerAssistants = [
  { label: "ChatGPT", url: "https://chatgpt.com/", Icon: OpenAiLogoIcon },
  { label: "Claude", url: "https://claude.ai/new", Icon: ClaudeLogoIcon },
  { label: "Google AI Mode", url: "https://www.google.com/search?udm=50", Icon: GoogleLogoIcon },
  { label: "Grok", url: "https://grok.com/", Icon: GrokLogoIcon },
  { label: "Perplexity", url: "https://www.perplexity.ai/search", Icon: PerplexityLogoIcon },
] as const;

interface FooterLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

interface FooterGroup {
  id: string;
  title: string;
  links: readonly FooterLinkItem[];
}

const socials = [
  { label: "YouTube", href: officialProfiles.youtube, Icon: YoutubeLogoIcon },
  { label: "Instagram", href: officialProfiles.instagram, Icon: InstagramLogoIcon },
  { label: "LinkedIn", href: officialProfiles.linkedin, Icon: LinkedinLogoIcon },
  { label: "Discord", href: discordUrl, Icon: DiscordLogoIcon },
] as const;

const esportsGameLinks: readonly FooterLinkItem[] = [
  { label: "BGMI", href: "/esports/bgmi" },
  { label: "PUBG Mobile", href: "/esports/pubg-mobile" },
  { label: "Free Fire MAX", href: "/esports/free-fire-max" },
  { label: "COD Mobile", href: "/esports/call-of-duty-mobile" },
  { label: "Valorant", href: "/esports/valorant" },
  { label: "CS2", href: "/esports/cs2" },
  { label: "PUBG PC", href: "/esports/pubg-pc" },
];

const esportsFeatureLinks: readonly FooterLinkItem[] = [
  { label: "Live Feed", href: "/esports" },
  { label: "Ongoing Events", href: "/esports/ongoing" },
  { label: "Past Events", href: "/esports/past-events" },
  { label: "Rankings", href: "/esports/rankings" },
  { label: "Calendar", href: "/esports/calendar" },
  { label: "Esports News", href: "/esports/news" },
];

const studyResourceLinks: readonly FooterLinkItem[] = [
  { label: "Study Notes", href: new URL("notes", xSkillUrl).href, external: true },
  { label: "Practice Arena", href: new URL("practice", xSkillUrl).href, external: true },
];

const studyLibraryLinks: readonly FooterLinkItem[] = [
  { label: "Official PYQs", href: new URL("pyq", xSkillUrl).href, external: true },
  { label: "Curated Books", href: new URL("books", xSkillUrl).href, external: true },
];

const studyStudioLink: FooterLinkItem = {
  label: "Study Studio",
  href: new URL("dashboard", xSkillUrl).href,
  external: true,
};

const xSkillLinks: readonly FooterLinkItem[] = [
  { label: "xSkill Overview", href: xSkillLaunchPath },
  ...studyResourceLinks,
  ...studyLibraryLinks,
  studyStudioLink,
];

const exploreLinks: readonly FooterLinkItem[] = [
  { label: "Realms", href: "/realms" },
  { label: "Creators", href: "/creators" },
  { label: "xStudio", href: "/xstudios" },
  { label: "Store", href: "/store" },
];

const companyLinks: readonly FooterLinkItem[] = [
  { label: "About us", href: "/about" },
  { label: "Our team", href: "/about#team" },
  { label: "Careers", href: "/careers" },
  { label: "Join Discord", href: discordUrl, external: true },
];

type FooterEditorial = {
  theme: string;
  quote: readonly [string, string];
};

const homeEditorial: FooterEditorial = {
  theme: "main",
  quote: ["Good games bring us together.", "What we make keeps us here."],
};

const footerEditorial = new Map<string, FooterEditorial>([
  [xSkillLaunchPath.slice(1), { theme: "xskill", quote: ["A good explanation gives you", "somewhere to start."] }],
  ["creators", { theme: "creators", quote: ["Start with something you wish", "someone had made."] }],
  ["xstudios", { theme: "studio", quote: ["Give the rough idea", "room to grow."] }],
  ["store", { theme: "store", quote: ["Good gear should", "feel like yours."] }],
  ["news", { theme: "news", quote: ["The score tells you what happened.", "The story tells you why."] }],
  ["guides", { theme: "guides", quote: ["A clear next step", "makes all the difference."] }],
  ["blog", { theme: "blog", quote: ["Some ideas stay with you", "long after the game ends."] }],
  ["about", { theme: "company", quote: ["A community grows when", "people keep showing up."] }],
  ["careers", { theme: "careers", quote: ["The best work starts", "with something you care about."] }],
  ["account", { theme: "account", quote: ["Take your time.", "Make this space yours."] }],
  ["privacy", { theme: "legal", quote: ["Your information deserves", "clear answers."] }],
  ["terms", { theme: "legal", quote: ["A fair community starts", "with clear rules."] }],
]);

function FooterItemLink({ item }: { item: FooterLinkItem }) {
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer">
        <span>{item.label}</span>
        <ArrowUpRightIcon size={13} weight="bold" aria-hidden="true" className={s.extIcon} />
      </a>
    );
  }
  return (
    <Link href={item.href}>
      <span>{item.label}</span>
    </Link>
  );
}

function FooterGroupLinks({ group, latest }: { group: FooterGroup; latest?: ReactNode }) {
  if (group.id === "editorial" && latest) return latest;

  const columns = group.id === "esports"
    ? [{ title: "Pages", links: group.links }, { title: "Games", links: esportsGameLinks }]
    : group.id === "xskill"
      ? [{ title: "Platform", links: group.links }, { title: "Study", links: [...studyResourceLinks, ...studyLibraryLinks, { label: "3D Library", href: new URL("books/3d", xSkillUrl).href, external: true }] }]
      : null;

  if (!columns) return group.links.map(item => <FooterItemLink key={item.href} item={item} />);

  return (
    <div className={editorial.splitLinks}>
      {columns.map(({ title, links }) => (
        <div key={title} role="group" aria-label={`${group.title} ${title.toLowerCase()}`}>
          <p>{title}</p>
          {links.map(item => <FooterItemLink key={item.href} item={item} />)}
        </div>
      ))}
    </div>
  );
}

function FooterAiLinks({ study }: { study: boolean }) {
  const prompt = study
    ? "What is xSkill by INFIRALS, and how can I get started? Use " + xSkillUrl + " and its official pages. Explain which study resources are open to everyone and which tools need an account. Link to the pages you used."
    : "What is INFIRALS, and what can I do there? Start with https://infirals.in/ and the official pages it links to. Explain its gaming community, esports coverage, creator work and xSkill study platform in plain language. Link to the pages you used.";

  return (
    <nav className={editorial.ai} aria-labelledby="footer-ai-heading">
      <p id="footer-ai-heading">
        <SparkleIcon size={17} weight="duotone" aria-hidden="true" />
        Ask AI about INFIRALS
      </p>
      <ul>
        {footerAssistants.map(({ label, url, Icon }) => {
          const href = new URL(url);
          href.searchParams.set("q", prompt);

          return (
            <li key={label}>
              <a href={href.href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <span className={editorial.iconGlyph} aria-hidden="true"><Icon size={19} /></span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function FooterLegalLinks() {
  return (
    <nav aria-label="Legal" className={editorial.legalLinks}>
      <Link href="/terms">Terms of service</Link>
      <Link href="/privacy">Privacy &amp; cookies</Link>
    </nav>
  );
}

const footerPets: Record<string, string> = {
  xskill: "study",
  news: "article-blue",
  guides: "article-green",
  blog: "article-violet",
  creators: "creators",
  studio: "studio",
  store: "store",
  company: "company",
  careers: "careers",
  account: "account",
  legal: "legal",
};

function articlePetForAccent(accent: string) {
  const hex = accent.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (!hex) return undefined;

  const [red, green, blue] = [0, 2, 4].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16));
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  if (range < 12) return undefined;

  const sector = max === red ? (green - blue) / range
    : max === green ? 2 + (blue - red) / range
      : 4 + (red - green) / range;
  const hue = (sector * 60 + 360) % 360;
  if (hue < 15 || hue >= 306) return "article-rose";
  if (hue < 83) return "article-amber";
  if (hue < 168) return "article-green";
  if (hue < 253) return "article-blue";
  return "article-violet";
}

function EditorialFooter({
  pathname,
  groups,
  onBackToTop,
  latest,
}: {
  pathname: string;
  groups: readonly FooterGroup[];
  onBackToTop: MouseEventHandler<HTMLAnchorElement>;
  latest?: ReactNode;
}) {
  const section = pathname.split("/")[1] ?? "";
  const { theme, quote } = footerEditorial.get(section) ?? homeEditorial;
  const [articlePet, setArticlePet] = useState<{ pathname: string; id: string } | null>(null);
  const pet = (articlePet?.pathname === pathname ? articlePet.id : undefined) ?? footerPets[theme] ?? "home";
  const footerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;
    if (!footer || !/^\/(?:blog\/[^/]+|(?:news|guides)\/[^/]+\/[^/]+)\/?$/.test(pathname)) return;

    let observer: MutationObserver | undefined;
    let artFrame = 0;
    const syncAccent = () => {
      const article = document.querySelector<HTMLElement>("#main[data-article-id], #main[data-blog-article]");
      if (!article) return false;
      const accent = getComputedStyle(article).getPropertyValue("--content-accent").trim();
      if (CSS.supports("color", accent)) {
        footer.style.setProperty("--footer-article-color", accent);
        footer.setAttribute("data-article-footer", "");
        const id = articlePetForAccent(accent) ?? footerPets[theme];
        cancelAnimationFrame(artFrame);
        artFrame = requestAnimationFrame(() => {
          setArticlePet(current => current?.pathname === pathname && current.id === id ? current : { pathname, id });
        });
      }
      observer?.disconnect();
      return true;
    };

    if (!syncAccent()) {
      observer = new MutationObserver(syncAccent);
      observer.observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("infirals:surface", syncAccent);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(artFrame);
      window.removeEventListener("infirals:surface", syncAccent);
      footer.removeAttribute("data-article-footer");
      footer.style.removeProperty("--footer-article-color");
    };
  }, [pathname, theme]);

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      className={editorial.root + " " + footerDisplay.variable}
      data-nav-tone="dark"
      data-footer-theme={theme}
    >
      <div className={editorial.upper} data-footer-layer="upper">
        <div className={editorial.frame}>
          <div className={editorial.contactBar}>
            <h2>Keep in touch.</h2>
            <nav className={editorial.socials} aria-label="INFIRALS on social media">
              <span className={editorial.socialsLabel} aria-hidden="true">Socials</span>
              {socials.map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={"INFIRALS on " + label}>
                  <span className={editorial.iconGlyph} aria-hidden="true"><Icon size={17} aria-hidden="true" /></span>
                </a>
              ))}
            </nav>
          </div>

          <div className={editorial.directoryViewport} data-footer-directory>
            <div className={editorial.directory}>
              {groups.map(group => (
                <nav key={group.id} className={editorial.links} aria-label={group.title}>
                  <h2>{group.title}</h2>
                  <FooterGroupLinks group={group} latest={latest} />
                </nav>
              ))}
            </div>

            <div className={editorial.accordions}>
              {groups.map(group => (
                <details key={group.id} className={editorial.accordion} data-footer-group={group.id}>
                  <summary>
                    {group.title}
                    <CaretDownIcon size={17} aria-hidden="true" />
                  </summary>
                  <nav className={editorial.links} aria-label={group.title}>
                    <FooterGroupLinks group={group} latest={latest} />
                  </nav>
                </details>
              ))}
            </div>
          </div>

          <div className={editorial.upperClosing}>
            <blockquote className={editorial.quote} data-footer-quote>
              <p>
                <span>{quote[0]}</span>{" "}
                <span>{quote[1]}</span>
              </p>
            </blockquote>
            <Image
              className={editorial.petArtwork}
              src={`/assets/footer-pets/single/${pet}.webp`}
              alt=""
              width={440}
              height={440}
              unoptimized
            />
          </div>
        </div>
      </div>

      <div className={editorial.lower} data-footer-layer="lower">
        <div className={editorial.frame}>
          <div className={editorial.lowerMain}>
            <Link href="/" className={editorial.brand} aria-label="INFIRALS home">
              <BrandLogo decorative inline />
              <span>INFIRALS</span>
            </Link>
            <FooterAiLinks study={theme === "xskill"} />
          </div>

          <div className={editorial.footerBar}>
            <details className={editorial.legalAccordion}>
              <summary>
                Legal
                <CaretDownIcon size={17} aria-hidden="true" />
              </summary>
              <FooterLegalLinks />
            </details>
            <span className={editorial.copyright}>© {new Date().getFullYear()} INFIRALS</span>
            <div className={editorial.desktopLegal}>
              <FooterLegalLinks />
            </div>
            <a className={editorial.backToTop} href="#top" onClick={onBackToTop}>
              Back to top
              <ArrowUpIcon size={15} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function SiteFooter({ latest, profilePreview = false, contentNavigation = { guides: false, news: false } }: {
  profilePreview?: boolean; contentNavigation?: ContentNavigation;
  latest?: ReactNode;
} = {}) {
  const pathname = usePathname();
  const esportsFooter = isPublicEsportsWorkspacePath(pathname);
  const esportsAboutFooter = pathname === "/esports/about" || pathname.startsWith("/esports/about/");
  const footer = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!esportsAboutFooter) return;
    const element = footer.current;
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!element || !header) return;
    const measure = () => {
      const h = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
      element.style.setProperty("--footer-header-bottom", `${h}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [esportsAboutFooter]);

  // Preserve exact route exclusions (Realms, Auth, Profile Edit, Admin, Public Profile)
  if (
    isAdminWorkspacePath(pathname) ||
    pathname.startsWith("/u/") ||
    pathname === "/account/profile/edit" ||
    pathname === "/realms" ||
    pathname === "/auth" ||
    (pathname === "/dev/profile-design" && !profilePreview)
  ) {
    return null;
  }

  const scrollToTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    window.dispatchEvent(new Event("infirals:scroll-top"));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Preserve Esports compact footer 100% untouched!
  if (esportsFooter) {
    return (
      <footer id="site-footer" ref={footer} className={"reference-footer " + s.footer} data-nav-tone="dark" data-esports-footer>
        <div className={s.inner}>
          <div className={s.bottom}>
            <p>© 2026 INFIRALS. All rights reserved.</p>
            <nav className={s.legal} aria-label="Legal">
              <Link href="/terms">Terms of Service</Link>
              <Link href="/privacy">Privacy &amp; Cookie Policy</Link>
            </nav>
            <a className={s.back} href="#top" aria-label="Back to top" onClick={scrollToTop}>
              <span>Back to top</span>
              <ArrowUpIcon size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    );
  }

  const discoverLinks: FooterLinkItem[] = [
    ...contentNavigationLinks(contentNavigation).map(l => ({ label: l.label, href: l.href })),
    { label: "Blog", href: "/blog" },
  ];

  if (!esportsAboutFooter) {
    const groups: readonly FooterGroup[] = [
      { id: "infirals", title: "INFIRALS", links: [
        { label: "About us", href: "/about" },
        ...exploreLinks,
        { label: "Careers", href: "/careers" },
      ] },
      { id: "esports", title: "Esports", links: esportsFeatureLinks },
      { id: "xskill", title: "xSkill", links: [
        { label: "Platform overview", href: xSkillLaunchPath },
        { label: "Open xSkill", href: xSkillUrl, external: true },
        studyStudioLink,
      ] },
      { id: "editorial", title: "Editorial", links: discoverLinks },
    ];
    return <EditorialFooter pathname={pathname} groups={groups} onBackToTop={scrollToTop} latest={latest} />;
  }

  const mobileGroups: readonly FooterGroup[] = [
    { id: "esports-games", title: "Esports Games", links: esportsGameLinks },
    { id: "esports-hub", title: "Esports Hub", links: esportsFeatureLinks },
    { id: "xskill", title: "xSkill", links: xSkillLinks },
    { id: "explore", title: "Explore", links: exploreLinks },
    { id: "discover", title: "Discover", links: discoverLinks },
    { id: "company", title: "Company", links: companyLinks },
  ];

  const year = new Date().getFullYear();

  return (
    <footer
      id="site-footer"
      ref={footer}
      className={s.curtainRoot}
      data-nav-tone="dark"
      data-footer-theme="main"
    >
      {/* UPPER SCULPTED CURVED CURTAIN: Viewport-fit desktop curtain + Perk-style mobile accordion deck */}
      <div className={s.curtainUpper}>
        <div className={s.curtainInner}>
          {/* Top Utility Bar (Desktop horizontal row | Mobile Perk-style stacked hairlines) */}
          <div className={s.utilityBar}>
            <div className={s.utilityLeft}>
              <span className={s.utilityPrompt}>
                How can we help?
              </span>
              <div className={s.utilityLinks}>
                <a className={s.utilityActionLink} href={xSkillUrl} target="_blank" rel="noopener noreferrer">
                  <span>Open xSkill</span>
                  <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" className={s.extIcon} />
                </a>
                <a className={s.utilityActionLink} href={discordUrl} target="_blank" rel="noopener noreferrer">
                  <span>Join Discord</span>
                  <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" className={s.extIcon} />
                </a>
                <Link className={s.utilityActionLink} href="/about">
                  <span>About INFIRALS</span>
                </Link>
              </div>
            </div>

            <div className={s.utilityRightDesktop}>
              <div className={s.socials}>
                {socials.map(({ label, href, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={"INFIRALS on " + label}>
                    <Icon size={17} aria-hidden="true" />
                  </a>
                ))}
              </div>
              <a className={s.backPill} href="#top" aria-label="Back to top" onClick={scrollToTop}>
                <span>Back to top</span>
                <ArrowUpIcon size={14} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* DESKTOP 5-COLUMN CLEAN DIRECTORY (Esports Games, Esports Hub, xSkill, Explore+Discover, Company) */}
          <div className={s.desktopDirectory}>
            <nav className={s.dirCol} aria-label="Footer Esports Games">
              <h3>Esports Games</h3>
              {esportsGameLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
            </nav>

            <nav className={s.dirCol} aria-label="Footer Esports Hub">
              <h3>Esports Hub</h3>
              {esportsFeatureLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
            </nav>

            <nav className={s.dirCol} aria-label="Footer xSkill">
              <h3>xSkill</h3>
              {xSkillLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
            </nav>

            <div className={s.dirStackedCol}>
              <nav className={s.dirCol} aria-label="Footer Explore">
                <h3>Explore</h3>
                {exploreLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
              </nav>
              <nav className={s.dirCol} aria-label="Footer Discover">
                <h3>Discover</h3>
                {discoverLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
              </nav>
            </div>

            <nav className={s.dirCol} aria-label="Footer Company">
              <h3>Company</h3>
              {companyLinks.map(item => <FooterItemLink key={item.href} item={item} />)}
            </nav>
          </div>

          {/* MOBILE PERK-STYLE NATIVE COLLAPSIBLE ACCORDIONS */}
          <div className={s.mobileAccordions}>
            {mobileGroups.map(group => (
              <details key={group.id} className={s.mobileAccordion} data-footer-mobile-accordion>
                <summary className={s.mobileAccordionSummary}>
                  <span>{group.title}</span>
                  <CaretDownIcon size={16} weight="bold" className={s.mobileCaret} aria-hidden="true" />
                </summary>
                <nav className={s.mobileAccordionBody} aria-label={"Footer " + group.title}>
                  {group.links.map(item => <FooterItemLink key={item.href} item={item} />)}
                </nav>
              </details>
            ))}

            {/* Perk-Style Mobile Centered Social Circles + Action Pill */}
            <div className={s.mobileSocialBlock}>
              <div className={s.socials}>
                {socials.map(({ label, href, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={"INFIRALS on " + label}>
                    <Icon size={18} aria-hidden="true" />
                  </a>
                ))}
              </div>
              <div className={s.mobileActionPills}>
                <a className={s.mobilePrimaryPill} href={discordUrl} target="_blank" rel="noopener noreferrer">
                  <span>Join Discord</span>
                  <ArrowUpRightIcon size={15} weight="bold" aria-hidden="true" />
                </a>
                <a className={s.backPill} href="#top" aria-label="Back to top" onClick={scrollToTop}>
                  <span>Top</span>
                  <ArrowUpIcon size={14} weight="bold" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Route-Aware Single Modern Sentence-Case Display Banner right above the sculpted bottom curve */}
        <div className={s.curtainBannerWrap} aria-hidden="true">
          <p className={s.curtainBannerText}>
            Play. Create. Learn with INFIRALS
            <span className={s.curtainBannerBang}>!</span>
          </p>
        </div>
      </div>

      {/* FULL-WIDTH LOWER STICKY FLOOR (Desktop sticky bottom-0 | Mobile Perk-style Legal Accordion + Brand Plate) */}
      <div className={s.stickyFloor}>
        <div className={s.floorInner}>
          {/* Mobile-only Perk-style Legal Accordion */}
          <details className={`${s.mobileAccordion} ${s.mobileFloorLegalAccordion}`} data-footer-mobile-accordion>
            <summary className={s.mobileAccordionSummary}>
              <span>Legal</span>
              <CaretDownIcon size={16} weight="bold" className={s.mobileCaret} aria-hidden="true" />
            </summary>
            <nav className={s.mobileAccordionBody} aria-label="Legal">
              <Link href="/terms">Terms of Service</Link>
              <Link href="/privacy">Privacy &amp; Cookie Policy</Link>
            </nav>
          </details>

          <div className={s.floorGrid}>
            <div className={s.floorBrandBlock}>
              <Link href="/" className={s.floorBrandLink} aria-label="INFIRALS home">
                <BrandLogo decorative inline />
                <span>INFIRALS</span>
              </Link>
              <p className={s.floorCopyright}>© {year} INFIRALS</p>
            </div>

            <nav className={s.floorColLinks} aria-label="Legal">
              <Link href="/terms">Terms of Service</Link>
              <Link href="/privacy">Privacy &amp; Cookie Policy</Link>
            </nav>

            <nav className={s.floorColLinks} aria-label="Platforms">
              <Link href="/esports">INFIRALS Esports</Link>
              <a href={xSkillUrl} target="_blank" rel="noopener noreferrer">
                <span>xSkill Open Learning</span>
                <ArrowUpRightIcon size={12} weight="bold" aria-hidden="true" className={s.extIcon} />
              </a>
            </nav>

            <nav className={s.floorColLinks} aria-label="Community">
              <Link href="/about">About INFIRALS</Link>
              <a href={discordUrl} target="_blank" rel="noopener noreferrer">
                <span>Discord Community</span>
                <ArrowUpRightIcon size={12} weight="bold" aria-hidden="true" className={s.extIcon} />
              </a>
            </nav>
          </div>

          <p className={s.floorDisclaimer}>
            INFIRALS — Independent community built in India for competitive esports coverage, gaming realms, creators, and open education.
          </p>
        </div>
      </div>
    </footer>
  );
}
