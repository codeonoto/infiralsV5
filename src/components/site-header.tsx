"use client";
import Link from "next/link";
import { PublicSiteHeader } from "./navigation/public-site-header";
import { SiteThemeControl, useSiteTheme } from "./site-theme";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";
import { ListIcon, XIcon, CaretDownIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { YoutubeLogoIcon, DiscordLogoIcon, InstagramLogoIcon, LinkedinLogoIcon } from "@/components/brand-icons";
import { Popover } from "radix-ui";
import "./desktop-navigation.css";
import { discordUrl, navigation } from "@/content/site";
import { isEsportsWorkspacePath } from "@/lib/esports/shell";
import { BrandLogo } from "./brand-logo";
import { RegisterButton } from "./register-button";
const ProfileMenu = dynamic(() => import("./accounts/profile-menu").then(module => module.ProfileMenu), {ssr:false});
const ProfileUtilities = dynamic(() => import("./account/profile-design/profile-toolbar").then(module => module.ProfileUtilities), {ssr:false});
import { useNavbarAccount } from "./accounts/use-navbar-account";
import { useNavbarPanelTone } from "./accounts/use-navbar-panel-tone";
import { contentNavigationPath } from "@/lib/content/navigation-path";
import { contentNavigationLinks } from "@/lib/content/discovery";
import type { ContentNavigation } from "@/lib/content/types";
const RealmsHeader = dynamic(() => import("./realms/realms-header").then(module => module.RealmsHeader));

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

function DesktopNavigation({ pathname, contentNavigation }: { pathname: string; contentNavigation: ContentNavigation }) {
  const groups = desktopGroups.map(group => group.label === "Discover" ? { ...group, items: [...contentNavigationLinks(contentNavigation), ...group.items] } : group);
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpened = useRef(false);
  const panel = useNavbarPanelTone(!!expanded, true, expanded);
  const canHover = () => matchMedia("(min-width: 1367px) and (hover: hover) and (pointer: fine)").matches;
  const cancelClose = () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setExpanded(null), 160); };
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  return <nav className="desktop-nav reference-nav" aria-label="Main navigation">
    {desktopLinks.map(({ label, href }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}<NavMarker/></Link>)}
    {groups.map(group => <Popover.Root key={group.label} open={expanded === group.label} onOpenChange={value => setExpanded(value ? group.label : null)}>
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
  const label = pathname === "/guides" || pathname.startsWith("/guides/") ? "GUIDE" : pathname === "/news" || pathname.startsWith("/news/") ? "NEWS" : pathname === "/blog" || pathname.startsWith("/blog/") ? "BLOG" : pathname.startsWith("/careers") ? "CAREERS" : pageLabels[pathname];
  return label ? <span className="wordmark-page" aria-hidden="true">{label}</span> : null;
}

export function SiteHeader(props: { profilePreview?: boolean; contentNavigation?: ContentNavigation } = {}) {
  const pathname = usePathname();
  if (isEsportsWorkspacePath(pathname)) return null;
  if (!props.profilePreview && pathname !== "/realms" && !pathname.startsWith("/u/") && pathname !== "/account/profile/edit" && !pathname.startsWith("/dev/profile")) return <PublicSiteHeader contentNavigation={props.contentNavigation}/>;
  return <SiteHeaderContent {...props} />;
}

function SiteHeaderContent({ profilePreview = false, contentNavigation = { guides: false, news: false } }: { profilePreview?: boolean; contentNavigation?: ContentNavigation } = {}) {
  const groups = desktopGroups.map(group => group.label === "Discover" ? { ...group, items: [...contentNavigationLinks(contentNavigation), ...group.items] } : group);
  const mobileGroups = mobilePageGroups.map((group, index) => index === 2 ? [...contentNavigationLinks(contentNavigation, true), ...group] : group);
  const pathname = contentNavigationPath(usePathname());
  const account = useNavbarAccount();
  const {mode} = useSiteTheme();
  const [open, setOpen] = useState(false);
  const motionEnabled = useMotionPreference();
  const menuMotion = motionEnabled;
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pathname === "/realms" || pathname === "/dev/profile-design" || pathname.startsWith("/blog/")) return;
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
      // Match the real controls exactly, including the signed-in account group.
      // Duplicate tone layers must not run their own responsive layout.
      const compact = window.matchMedia("(max-width:1300px)").matches;
      const slots = compact ? [".wordmark", ".reference-account-actions", ".reference-menu-button"] : [".wordmark", ".reference-nav", ".reference-nav-actions"];
      const geometry = slots.map(selector => ({selector, rect:element.querySelector<HTMLElement>(`:scope > .header-inner ${selector}`)?.getBoundingClientRect()}));
      element.querySelectorAll<HTMLElement>(".header-tone-layer").forEach(layer => {
        layer.querySelectorAll<HTMLElement>(".wordmark,.reference-nav,.reference-nav-actions,.reference-account-actions,.reference-menu-button").forEach(copy=>{
          if(!slots.some(selector=>copy.matches(selector))) ["position","left","top","width","height","margin"].forEach(property=>copy.style.removeProperty(property));
        });
        geometry.forEach(({selector,rect}) => {
          const copy=layer.querySelector<HTMLElement>(selector);
          if(!copy||!rect)return;
          Object.assign(copy.style,{position:"absolute",left:`${snap(rect.left-headerRect.left)}px`,top:`${snap(rect.top-headerRect.top)}px`,width:`${rect.width}px`,height:`${rect.height}px`,margin:"0"});
        });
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
    element.querySelectorAll<HTMLElement>(":scope > .header-inner, :scope > .header-inner .reference-nav-actions").forEach(node=>observer.observe(node));
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  }, [pathname, mode]);
  if ((pathname.startsWith("/u/") || pathname === "/dev/profile-design" || pathname === "/account/profile/edit") && !profilePreview) return null;
  if (pathname === "/realms") return <RealmsHeader />;
  return <header ref={header} className="site-header reference-header" data-auth={pathname === "/auth" || pathname.startsWith("/account")} data-creators={pathname === "/creators"} data-tone={pathname === "/esports/about" || pathname === "/about" || pathname.startsWith("/careers") ? "dark" : "canvas"} data-home={pathname === "/"} data-about={pathname === "/about" || pathname.startsWith("/careers")}>
    {pathname === "/" && <div className="header-hero-glass" aria-hidden="true" style={{backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)"}}/>}
    <div className="header-inner">
      <Link className="wordmark" href="/" aria-label="INFIRALS home" aria-current={pathname === "/" ? "page" : undefined} onClick={event => { if (pathname === "/") {event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({top:0,behavior:"instant"});} }}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></Link>
      <DesktopNavigation key={pathname} pathname={pathname} contentNavigation={contentNavigation}/>
      <div className="reference-nav-actions"><SiteThemeControl/><div className="reference-account-actions">{account ? <><ProfileUtilities className="reference-utilities" navbar/><ProfileMenu {...account} navbar /></> : account === undefined ? null : <RegisterButton className="reference-register"/>}</div><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button className="reference-menu-button" aria-label="Open navigation"><ListIcon size={24} aria-hidden="true"/></button></Dialog.Trigger><Dialog.Portal forceMount><AnimatePresence>
        {open && <Dialog.Overlay forceMount asChild key="menu-overlay"><motion.div className="registration-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:menuMotion ? .3 : 0}}/></Dialog.Overlay>}
        {open && <Dialog.Content forceMount asChild key="mobile-menu"><motion.div className="reference-mobile-menu" initial={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 1}} animate={{y:0,opacity:1}} exit={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 0}} transition={{duration:menuMotion ? .48 : 0,ease:[.22,1,.36,1]}}>
        <Dialog.Title className="sr-only">INFIRALS navigation</Dialog.Title>
        <Dialog.Description className="sr-only">Explore our platforms, worlds, creators and community.</Dialog.Description>
        <div className="mobile-menu-top"><SiteThemeControl/><Dialog.Close className="mobile-menu-close" aria-label="Close navigation"><XIcon size={24} aria-hidden="true"/></Dialog.Close>{account === undefined ? null : <Link className="mobile-menu-register" href={account ? "/account" : "/auth"} onClick={() => setOpen(false)}>{account ? "My Profile" : "Register now"}</Link>}</div>
        <nav aria-label="Mobile navigation">
          <Link href="/" className="mobile-menu-brand" aria-label="INFIRALS home" onClick={() => setOpen(false)}><BrandLogo decorative/><span>INFIRALS</span></Link>
          {mobileGroups.map((group,index) => <div className="mobile-menu-page-group" key={group[0].href}>
            {index > 0 && <span className="mobile-menu-divider" aria-hidden="true"/>}
            {group.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)) ? "page" : undefined} onClick={() => setOpen(false)}>{item.label}<NavMarker/></Link>)}
          </div>)}
        </nav>
        <div className="mobile-menu-socials"><a href="https://www.youtube.com/@infirals" aria-label="INFIRALS on YouTube"><YoutubeLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href={discordUrl} aria-label="INFIRALS on Discord"><DiscordLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.instagram.com/infirals/" aria-label="INFIRALS on Instagram"><InstagramLogoIcon size={25} aria-hidden="true"/></a><a href="https://www.linkedin.com/company/infirals/" aria-label="INFIRALS on LinkedIn"><LinkedinLogoIcon size={25} weight="fill" aria-hidden="true"/></a></div>
      </motion.div></Dialog.Content>}
      </AnimatePresence></Dialog.Portal></Dialog.Root></div>
    </div>
    {(pathname.startsWith("/blog/") ? [] : ["dark","white"]).map(skin => <div key={skin} className="header-tone-layer" data-skin={skin} aria-hidden="true" inert>
      <div className="header-inner"><span className="wordmark" data-current={pathname === "/" || undefined}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></span><div className="desktop-nav reference-nav">{desktopLinks.map(item => <span className="nav-label" data-current={pathname === item.href || undefined} key={item.href}>{item.label}<NavMarker/></span>)}{groups.map(group => <span className="nav-label desktop-dropdown-label" data-current={group.items.some(item => pathname === item.href.split("#")[0] || pathname.startsWith(`${item.href}/`)) || undefined} key={group.label}>{group.label}<CaretDownIcon size={15}/><NavMarker/></span>)}<span className="nav-label" data-current={pathname === "/store" || undefined}>Store<NavMarker/></span></div><div className="reference-nav-actions"><SiteThemeControl decorative/><div className="reference-account-actions">{account ? <><ProfileUtilities className="reference-utilities" navbar decorative/><ProfileMenu {...account} navbar decorative /></> : account === undefined ? null : <span className="reference-register">Register now</span>}</div><span className="reference-menu-button"><ListIcon size={24}/></span></div></div>
    </div>)}
  </header>;
}
