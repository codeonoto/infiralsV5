"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";
import { YoutubeLogoIcon, DiscordLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, ListIcon, XIcon, CaretDownIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import "./desktop-navigation.css";
import { discordUrl, navigation } from "@/content/site";
import { BrandLogo } from "./brand-logo";
import { RegisterButton } from "./register-button";
import { RealmsHeader } from "./realms/realms-header";

const mobilePageGroups = [
  [{label:"HOME",href:"/"},{label:"REALMS",href:"/realms"},
    {label:"CREATORS",href:"/creators"},{label:"ESPORTS",href:"/esports"}],
  [{label:"XSTUDIO",href:"/xstudios"},{label:"XSKILL",href:"/xskills"}],
  [{label:"BLOGS",href:"/blog"},{label:"ABOUT US",href:"/about"},{label:"CAREER",href:"/careers"}],
];

function NavMarker() {
  return <svg className="nav-marker" viewBox="0 0 120 15" preserveAspectRatio="none" aria-hidden="true"><path d="M4 9 Q35 2 115 7 M10 12 Q58 6 108 10"/></svg>;
}

const desktopLinks = navigation.slice(0, 3);
const desktopGroups = [
  { label: "Explore", items: [{ label: "xStudio", href: "/xstudios" }, { label: "xSkill", href: "/xskills" }] },
  { label: "Discover", items: [{ label: "Blogs", href: "/blog" }, { label: "About us", href: "/about" }, { label: "Our Team", href: "/about#team" }] },
];

function DesktopNavigation({ pathname }: { pathname: string }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpened = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const canHover = () => matchMedia("(min-width: 1367px) and (hover: hover) and (pointer: fine)").matches;
  const cancelClose = () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setExpanded(null), 160); };
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  useEffect(() => {
    if (!expanded) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = panel.current;
      const nav = document.querySelector<HTMLElement>(".reference-header > .header-inner .reference-nav");
      if (!element || !nav) return;
      const rect = element.getBoundingClientRect();
      const base = getComputedStyle(nav);
      element.style.background = base.backgroundColor;
      element.style.color = base.color;
      element.style.filter = base.filter;
      element.style.backdropFilter = base.backdropFilter;
      element.style.setProperty("-webkit-backdrop-filter", base.getPropertyValue("-webkit-backdrop-filter"));
      const paths: Record<string, string[]> = { dark: [], white: [] };
      // Use the panel's own geometry so section colours reach it before the navbar.
      document.querySelectorAll<HTMLElement>("[data-nav-tone]").forEach(section => {
        const tone = section.dataset.navTone || "canvas";
        if (!paths[tone]) return;
        const bounds = section.getBoundingClientRect();
        if (bounds.bottom <= rect.top || bounds.top >= rect.bottom) return;
        const surface = section.matches(".home-black, .home-white") ? getComputedStyle(section, "::before") : getComputedStyle(section);
        const inset = section.matches(".home-black, .home-white") ? parseFloat(surface.left) || 0 : 0;
        const left = bounds.left - rect.left + inset;
        const right = bounds.right - rect.left - inset;
        const top = bounds.top - rect.top;
        const bottom = bounds.bottom - rect.top;
        const radius = Math.min((parseFloat(surface.borderTopLeftRadius) || 0) * bounds.width / section.offsetWidth, (right - left) / 2);
        paths[tone].push(radius > 0 ? `M ${left+radius} ${top} H ${right-radius} A ${radius} ${radius} 0 0 1 ${right} ${top+radius} V ${bottom} H ${left} V ${top+radius} A ${radius} ${radius} 0 0 1 ${left+radius} ${top} Z` : `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`);
      });
      element.querySelectorAll<HTMLElement>(".desktop-dropdown-tone").forEach(layer => {
        const skin = layer.dataset.skin || "";
        const source = document.querySelector<HTMLElement>(`.header-tone-layer[data-skin="${skin}"] .reference-nav`);
        if (!source) return;
        const style = getComputedStyle(source);
        layer.style.background = style.backgroundColor;
        layer.style.color = style.color;
        layer.style.filter = style.filter;
        layer.style.backdropFilter = style.backdropFilter;
        layer.style.setProperty("-webkit-backdrop-filter", style.getPropertyValue("-webkit-backdrop-filter"));
        layer.style.clipPath = `path("${paths[skin]?.join(" ") || "M 0 0 H 0 V 0 Z"}")`;
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    const observer = new ResizeObserver(schedule);
    if (panel.current) observer.observe(panel.current);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  }, [expanded]);
  return <nav className="desktop-nav reference-nav" aria-label="Main navigation">
    {desktopLinks.map(({ label, href }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}<NavMarker/></Link>)}
    {desktopGroups.map(group => <Popover.Root key={group.label} open={expanded === group.label} onOpenChange={value => setExpanded(value ? group.label : null)}>
      <Popover.Trigger className="nav-label desktop-dropdown-trigger" onPointerEnter={event => { if (event.pointerType === "mouse" && canHover()) { cancelClose(); hoverOpened.current = true; setExpanded(group.label); } }} onPointerLeave={event => { if (event.pointerType === "mouse" && canHover() && hoverOpened.current) scheduleClose(); }} onClick={event => { if (event.detail > 0 && canHover()) event.preventDefault(); else hoverOpened.current = false; }} data-current={group.items.some(item => pathname === item.href.split("#")[0] || pathname.startsWith(`${item.href}/`)) || undefined}>{group.label}<CaretDownIcon size={15} aria-hidden="true"/><NavMarker/></Popover.Trigger>
      <Popover.Portal><Popover.Content ref={panel} className="desktop-dropdown" sideOffset={22} align="end" collisionPadding={20} aria-label={group.label} onPointerEnter={cancelClose} onPointerLeave={event => { if (event.pointerType === "mouse" && canHover() && hoverOpened.current) scheduleClose(); }} onOpenAutoFocus={event => { if (hoverOpened.current) event.preventDefault(); }} onCloseAutoFocus={event => { if (hoverOpened.current) event.preventDefault(); }}>
        <p className="desktop-dropdown-heading">{group.label}</p>
        {group.items.map(item => <Popover.Close asChild key={item.href}><Link href={item.href} className="desktop-dropdown-link" aria-current={!item.href.includes("#") && pathname === item.href ? "page" : undefined}><span className="desktop-dropdown-text">{item.label}<NavMarker/></span><ArrowUpRightIcon size={20} aria-hidden="true"/></Link></Popover.Close>)}
        {pathname.startsWith("/blog/") ? null : ["dark", "white"].map(skin => <div key={skin} className="desktop-dropdown-tone" data-skin={skin} aria-hidden="true" inert>
          <p className="desktop-dropdown-heading">{group.label}</p>
          {group.items.map(item => <span key={item.href} className="desktop-dropdown-link" data-current={!item.href.includes("#") && pathname === item.href || undefined}><span className="desktop-dropdown-text">{item.label}<NavMarker/></span><ArrowUpRightIcon size={20}/></span>)}
        </div>)}
      </Popover.Content></Popover.Portal>
    </Popover.Root>)}
    <Link href="/store" aria-current={pathname === "/store" ? "page" : undefined}>Store<NavMarker/></Link>
  </nav>;
}

const pageLabels: Record<string, string> = { "/about": "ABOUT", "/career": "CAREERS", "/careers": "CAREERS", "/terms": "TERMS", "/privacy": "PRIVACY & COOKIES" };
function PageLabel({ pathname }: { pathname: string }) {
  const label = pathname === "/blog" || pathname.startsWith("/blog/") ? "BLOG" : pathname.startsWith("/careers") ? "CAREERS" : pageLabels[pathname];
  return label ? <span className="wordmark-page" aria-hidden="true">{label}</span> : null;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const motionEnabled = useMotionPreference();
  const reducedMotion = useReducedMotion();
  const menuMotion = motionEnabled && !reducedMotion;
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pathname === "/realms" || pathname.startsWith("/blog/")) return;
    const element = header.current;
    if (!element) return;
    let frame = 0;
    delete element.dataset.creatorsWhite;
    const update = () => {
      frame = 0;
      const expandingChapter = document.querySelector<HTMLElement>(".home-black");
      const chapterTransform = expandingChapter ? getComputedStyle(expandingChapter).transform : "none";
      const chapterScale = chapterTransform === "none" ? 1 : new DOMMatrixReadOnly(chapterTransform).a;
      const headerRect = element.getBoundingClientRect();
      // End the glass before the dark surface enters its feathered area.
      const chapterNearHeader = !!expandingChapter && expandingChapter.getBoundingClientRect().top <= headerRect.bottom + 96;
      const heroRest = String(pathname === "/" && !chapterNearHeader && (window.scrollY <= 1 || chapterScale < 0.9999));
      const pixelRatio = window.devicePixelRatio || 1;
      const snap = (value: number) => Math.round(value * pixelRatio) / pixelRatio;
      const paths: Record<string, string[]> = {dark: [], white: []};
      document.querySelectorAll<HTMLElement>("[data-nav-tone]").forEach(section => {
        const tone = section.dataset.navTone || "canvas";
        if (!paths[tone]) return;
        const rect = section.getBoundingClientRect();
        if (rect.bottom <= headerRect.top || rect.top >= headerRect.bottom) return;
        const surface = section.matches(".home-black, .home-white") ? getComputedStyle(section, "::before") : getComputedStyle(section);
        const inset = section.matches(".home-black, .home-white") ? parseFloat(surface.left) || 0 : 0;
        const left = snap(rect.left - headerRect.left + inset);
        const right = snap(rect.right - headerRect.left - inset);
        const top = snap(rect.top - headerRect.top);
        const bottom = snap(rect.bottom - headerRect.top);
        const scale = rect.width / section.offsetWidth;
        const radius = Math.min((parseFloat(surface.borderTopLeftRadius) || 0) * scale, (right-left)/2);
        // Circular arcs match the actual CSS corners, even while the chapter scales.
        paths[tone].push(radius > 0 ? `M ${left+radius} ${top} H ${right-radius} A ${radius} ${radius} 0 0 1 ${right} ${top+radius} V ${bottom} H ${left} V ${top+radius} A ${radius} ${radius} 0 0 1 ${left+radius} ${top} Z` : `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`);
      });
      // Finish geometry reads before changing styles; unchanged masks need no write.
      if (element.dataset.heroRest !== heroRest) element.dataset.heroRest = heroRest;
      element.querySelectorAll<HTMLElement>(".header-tone-layer").forEach(layer => {
        const path = paths[layer.dataset.skin || ""]?.join(" ") || "M 0 0 H 0 V 0 Z";
        const clip = `path("${path}")`;
        if (layer.style.clipPath !== clip) layer.style.clipPath = clip;
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  }, [pathname]);
  if (pathname === "/realms") return <RealmsHeader />;
  return <header ref={header} className="site-header reference-header" data-creators={pathname === "/creators"} data-blog-article={pathname.startsWith("/blog/")} data-tone={pathname.startsWith("/blog/") ? "white" : pathname === "/esports" || pathname === "/about" || pathname === "/blog" || pathname.startsWith("/careers") ? "dark" : "canvas"} data-home={pathname === "/"} data-about={pathname === "/about" || pathname.startsWith("/blog") || pathname.startsWith("/careers")}>
    {pathname === "/" && <div className="header-hero-glass" aria-hidden="true" style={{backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)"}}/>}
    <div className="header-inner">
      <Link className="wordmark" href="/" aria-label="INFIRALS home" aria-current={pathname === "/" ? "page" : undefined} onClick={event => { if (pathname === "/") {event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({top:0,behavior:"instant"});} }}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></Link>
      <DesktopNavigation key={pathname} pathname={pathname}/>
      <div className="reference-nav-actions"><RegisterButton className="reference-register"/><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button className="reference-menu-button" aria-label="Open navigation"><ListIcon size={24} aria-hidden="true"/></button></Dialog.Trigger><Dialog.Portal forceMount><AnimatePresence>
        {open && <Dialog.Overlay forceMount asChild key="menu-overlay"><motion.div className="registration-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:menuMotion ? .3 : 0}}/></Dialog.Overlay>}
        {open && <Dialog.Content forceMount asChild key="mobile-menu"><motion.div className="reference-mobile-menu" initial={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 1}} animate={{y:0,opacity:1}} exit={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 0}} transition={{duration:menuMotion ? .48 : 0,ease:[.22,1,.36,1]}}>
        <Dialog.Title className="sr-only">INFIRALS navigation</Dialog.Title>
        <Dialog.Description className="sr-only">Explore our platforms, worlds, creators and community.</Dialog.Description>
        <div className="mobile-menu-top"><Dialog.Close className="mobile-menu-close" aria-label="Close navigation"><XIcon size={24} aria-hidden="true"/></Dialog.Close><Link className="mobile-menu-register" href="/#register" onClick={() => setOpen(false)}>Register now</Link></div>
        <nav aria-label="Mobile navigation">
          <Link href="/" className="mobile-menu-brand" aria-label="INFIRALS home" onClick={() => setOpen(false)}><BrandLogo decorative/><span>INFIRALS</span></Link>
          {mobilePageGroups.map((group,index) => <div className="mobile-menu-page-group" key={group[0].href}>
            {index > 0 && <span className="mobile-menu-divider" aria-hidden="true"/>}
            {group.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)) ? "page" : undefined} onClick={() => setOpen(false)}>{item.label}<NavMarker/></Link>)}
          </div>)}
        </nav>
        <div className="mobile-menu-socials"><a href="https://www.youtube.com/@infirals" aria-label="INFIRALS on YouTube"><YoutubeLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href={discordUrl} aria-label="INFIRALS on Discord"><DiscordLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.instagram.com/infirals/" aria-label="INFIRALS on Instagram"><InstagramLogoIcon size={25} aria-hidden="true"/></a><a href="https://www.linkedin.com/company/infirals/" aria-label="INFIRALS on LinkedIn"><LinkedinLogoIcon size={25} weight="fill" aria-hidden="true"/></a></div>
      </motion.div></Dialog.Content>}
      </AnimatePresence></Dialog.Portal></Dialog.Root></div>
    </div>
    {(pathname.startsWith("/blog/") ? [] : ["dark","white"]).map(skin => <div key={skin} className="header-tone-layer" data-skin={skin} aria-hidden="true" inert>
      <div className="header-inner"><span className="wordmark" data-current={pathname === "/" || undefined}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></span><div className="desktop-nav reference-nav">{desktopLinks.map(item => <span className="nav-label" data-current={pathname === item.href || undefined} key={item.href}>{item.label}<NavMarker/></span>)}{desktopGroups.map(group => <span className="nav-label desktop-dropdown-label" data-current={group.items.some(item => pathname === item.href.split("#")[0] || pathname.startsWith(`${item.href}/`)) || undefined} key={group.label}>{group.label}<CaretDownIcon size={15}/><NavMarker/></span>)}<span className="nav-label" data-current={pathname === "/store" || undefined}>Store<NavMarker/></span></div><div className="reference-nav-actions"><span className="reference-register">Register now</span><span className="reference-menu-button"><ListIcon size={24}/></span></div></div>
    </div>)}
  </header>;
}
