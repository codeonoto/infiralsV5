"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { DiscordLogoIcon, YoutubeLogoIcon, LinkedinLogoIcon, InstagramLogoIcon } from "@/components/brand-icons";
import { discordUrl } from "@/content/site";
import type { ContentNavigation } from "@/lib/content/types";
import type { FooterArticleSection } from "@/lib/content/footer-articles";
import { footerTitleLabel } from "@/lib/content/footer-title";
import { contentNavigationLinks } from "@/lib/content/discovery";
import { BrandLogo } from "./brand-logo";
import { isEsportsWorkspacePath } from "@/lib/esports/shell";
import s from "./site-footer.module.css";

const socials = [
  { label: "YouTube", href: "https://www.youtube.com/@infirals", Icon: YoutubeLogoIcon },
  { label: "Instagram", href: "https://www.instagram.com/infirals/", Icon: InstagramLogoIcon },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/infirals/", Icon: LinkedinLogoIcon },
  { label: "Discord", href: discordUrl, Icon: DiscordLogoIcon },
];
export function SiteFooter({ profilePreview = false, contentNavigation = { guides: false, news: false }, latest = [] }: {
  profilePreview?: boolean; contentNavigation?: ContentNavigation;
  latest?: readonly FooterArticleSection[];
} = {}) {
  const pathname = usePathname();
  const esportsHome = pathname === "/esports";
  const [publishedLatest, setPublishedLatest] = useState<readonly FooterArticleSection[]>();
  useEffect(() => {
    if (esportsHome) return;
    const controller = new AbortController();
    void fetch("/api/content/latest", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(value => {
        if (Array.isArray(value) && !controller.signal.aborted) setPublishedLatest(value);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pathname, esportsHome]);
  const articleSections = publishedLatest ?? latest;
  const footer = useRef<HTMLElement>(null);
  useEffect(() => {
    if (esportsHome) return;
    const element = footer.current;
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!element || !header) return;
    const measure = () => element.style.setProperty("--footer-header-bottom", Math.max(0, header.getBoundingClientRect().bottom) + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [pathname, esportsHome]);
  if ((!esportsHome && isEsportsWorkspacePath(pathname)) || pathname.startsWith("/u/") || pathname === "/account/profile/edit" || pathname === "/realms" || pathname === "/auth" || (pathname === "/dev/profile-design" && !profilePreview)) return null;
  const groups = [
    { title: "Explore", links: [{ label: "Realms", href: "/realms" }, { label: "Creators", href: "/creators" }, { label: "Esports", href: "/esports" }] },
    { title: "Discover", links: [...contentNavigationLinks(contentNavigation), { label: "Blog", href: "/blog" }] },
    { title: "Coming next", links: [{ label: "xStudio", href: "/xstudios" }, { label: "xSkills", href: "/xskills" }, { label: "Store", href: "/store" }] },
    { title: "Company", links: [{ label: "About us", href: "/about" }, { label: "Our team", href: "/about#team" }, { label: "Careers", href: "/careers" }] },
  ];
  const directory = <div className={s.directory}>{groups.map(group => <nav className={s.links} key={group.title} aria-label={"Footer " + group.title}>
    <h3>{group.title}</h3>
    {group.links.map(link => <Link key={link.href} href={link.href}><span>{link.label}</span></Link>)}
  </nav>)}</div>;
  const articleLinks = articleSections.length > 0 && <section className={s.latest} aria-label="Latest articles">
    {articleSections.map(section => <nav key={section.href} className={s.latestColumn} aria-label={"Latest " + section.title}>
      <div className={s.latestHeading}>
        <h3><Link href={section.href}>{section.title}</Link></h3>
        <Link className={s.allArticles} href={section.href} aria-label={"All " + section.title.toLowerCase()}><ArrowUpRightIcon size={18} aria-hidden="true" /></Link>
      </div>
      <ol>{section.articles.map((article, index) => <li key={article.href}>
        <Link href={article.href} aria-label={article.title} title={article.title}>
          <span className={s.articleNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className={s.articleTitle}>{footerTitleLabel(article.title)}</span>
        </Link>
      </li>)}</ol>
    </nav>)}
  </section>;
  return <footer id="site-footer" ref={footer} className={"reference-footer " + s.footer} data-nav-tone="dark" data-esports-footer={esportsHome || undefined}><div className={s.inner}>
    {!esportsHome && <>
      <div className={s.heading}><h2>Keep in touch.</h2><div className={s.actions}>
        <a className={s.primary} href={discordUrl} target="_blank" rel="noopener noreferrer">Join Discord<ArrowUpRightIcon size={18} aria-hidden="true" /></a>
        <Link href="/about">About INFIRALS<ArrowUpRightIcon size={18} aria-hidden="true" /></Link>
      </div></div>
      <div className={s.grid}><div className={s.intro}><div className={s.identity}>
        <Link href="/" className={s.brand} aria-label="INFIRALS home"><BrandLogo decorative /><span>INFIRALS</span></Link>
        <p>A community for gaming and creative work.</p>
        <div className={s.socials}>{socials.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={"INFIRALS on " + label}><Icon size={19} aria-hidden="true" /></a>)}</div>
      </div></div>{directory}</div>
      {articleLinks}
    </>}
    <div className={s.bottom}><p>© 2026 INFIRALS. All rights reserved.</p><nav className={s.legal} aria-label="Legal"><Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy &amp; Cookie Policy</Link></nav><a className={s.back} href="#top" aria-label="Back to top" onClick={event => { event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({ top: 0, behavior: "instant" }); }}><span>Back to top</span><ArrowUpIcon size={18} aria-hidden="true" /></a></div>
  </div></footer>;
}
