"use client";
import type { PublicProgress } from "@/lib/member-profile/progress.mjs";
import { ProfileWebsiteLevel } from "./profile-website-level";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { Style_Script } from "next/font/google";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChartBar, GameController, Globe, UsersThree } from "@phosphor-icons/react";
import { KickLogoIcon, TwitchLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, XLogoIcon, YoutubeLogoIcon } from "@/components/brand-icons";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { belongsInSocialHub } from "./profile-connection-categories";
import styles from "./profile-glass-overview.module.css";
import { ProfileGameActivityCard, ProfileSpotifyCard } from "./profile-music-activity";
import { ProfileStatusBadge, ProfileVerificationBadge } from "./profile-verification-badge";
import { ProfileVisitorEmpty } from "./profile-visitor-empty";
import {ProfileLoadingIndicator} from "./profile-panel-states";
import { ProfileEmptyContent } from "./profile-panel-states";
import { ProfileStoryStats } from "./profile-game-widgets";
import type { LibraryRecord } from "./profile-games-model";
import type { ProfileCharacter, ProfileConnectionMap } from "./profile-editor-model";
const socialCountFormat = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const mobileOverviewQuery = "(max-width:767px), (max-width:1023px) and (pointer:coarse)";
const subscribeMobileOverview = (notify: () => void) => {
  const media = window.matchMedia(mobileOverviewQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const isMobileOverview = () => window.matchMedia(mobileOverviewQuery).matches;
const desktopOverview = () => false;
const socialCountFont = Style_Script({ preload: false, subsets: ["latin"], weight: "400", display: "swap" });

const socialCatalog = [
  { id: "youtube", name: "YouTube", metric: "Subscribers", count: "12.4K", progress: 76, color: "#ff4545", Icon: YoutubeLogoIcon },
  { id: "instagram", name: "Instagram", metric: "Followers", count: "8.2K", progress: 61, color: "#f36c9e", Icon: InstagramLogoIcon },
  { id: "x", name: "X", metric: "Followers", count: "1.6K", progress: 43, color: "#252525", Icon: XLogoIcon },
  { id: "linkedin", name: "LinkedIn", metric: "Followers", count: "4.8K", progress: 68, color: "#0a86c3", Icon: LinkedinLogoIcon },
  { id: "twitch", name: "Twitch", metric: "Followers", color: "#9146ff", Icon: TwitchLogoIcon },
];
export function ProfileGlassOverview({ quote, displayName, records, character, socialConnections, active, reduceEffects = false, empty = false, spotify = "", visitor = false, onAdd, statsPanel, activityPanel, progress }: { progress?: PublicProgress; quote: string; displayName: string; completedWebsiteTasks: string[]; records: LibraryRecord[]; character: ProfileCharacter; socialConnections: ProfileConnectionMap; active: boolean; reduceEffects?: boolean; empty?: boolean; spotify?: string; visitor?: boolean; onAdd: (section: string) => void; statsPanel?: ReactNode; activityPanel?: ReactNode }) {
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reduceEffects || systemReducedMotion;
  const [page, setPage] = useState(0);
  const [loadedCharacter, setLoadedCharacter] = useState("");
  const [failedCharacter, setFailedCharacter] = useState("");
  const mobile = useSyncExternalStore(subscribeMobileOverview, isMobileOverview, desktopOverview);
  const socialPageSize = mobile ? 2 : 4;
  const stageRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const strip = stage?.querySelector<HTMLElement>('[aria-label="Social profiles"]');
    const image = stage?.querySelector<HTMLImageElement>('[data-hero-character="sharp"]');
    const hero = strip?.parentElement;
    const copy = stage?.querySelector<HTMLElement>(`.${styles.heroCopy}`);
    const bio = stage?.querySelector<HTMLElement>('[data-bio="true"]');
    if (!strip || !hero) return;
    const alignBlur = () => {
      if (!hero.clientHeight) return;
      // Offset coordinates stay in the fitted canvas's CSS pixels, even when
      // the dashboard is scaled. Only the covered part of the art is blurred.
      hero.style.setProperty("--social-blur-top", `${strip.offsetTop}px`);
      hero.style.setProperty("--social-blur-right", `${Math.max(0, hero.clientWidth - strip.offsetLeft - strip.offsetWidth)}px`);
      hero.style.setProperty("--social-blur-bottom", `${Math.max(0, hero.clientHeight - strip.offsetTop - strip.offsetHeight)}px`);
      hero.style.setProperty("--social-blur-left", `${strip.offsetLeft}px`);
      if (image) hero.style.setProperty("--social-character-cut", `${Math.max(0, image.offsetTop + image.offsetHeight - strip.offsetTop)}px`);
      const bioTop = copy ? copy.offsetTop + copy.offsetHeight : 100;
      hero.style.setProperty("--hero-bio-top", `${bioTop}px`);
      hero.style.setProperty("--hero-bio-bottom", `${Math.max(0, hero.clientHeight - strip.offsetTop) + 16}px`);
      if (bio) {
        const lineHeight = parseFloat(getComputedStyle(bio).lineHeight) || 21;
        hero.style.setProperty("--hero-bio-lines", `${Math.max(1, Math.floor((strip.offsetTop - 16 - bioTop) / lineHeight))}`);
      }
    };
    alignBlur();
    const observer = new ResizeObserver(alignBlur);
    observer.observe(hero); observer.observe(strip); if (image) observer.observe(image); if (copy) observer.observe(copy);
    return () => {
      observer.disconnect();
      ["--social-blur-top", "--social-blur-right", "--social-blur-bottom", "--social-blur-left", "--social-character-cut", "--hero-bio-top", "--hero-bio-bottom", "--hero-bio-lines"].forEach(name => hero.style.removeProperty(name));
    };
  }, [character.src, active, quote]);
  const socialPlatforms = [...socialCatalog, ...Object.entries(socialConnections).filter(([id,value])=>belongsInSocialHub(id,value)&&!socialCatalog.some(item=>item.id===id)).map(([id])=>({id,name:id.charAt(0).toUpperCase()+id.slice(1),metric:"Followers",color:id==="kick"?"#53fc18":"#74864e",Icon:id==="kick"?KickLogoIcon:Globe}))];
  const socialMaximum = 10_000;
  const socials = socialPlatforms.filter(item => socialConnections[item.id] && belongsInSocialHub(item.id, socialConnections[item.id])).map(item => ({ ...item, metric: item.metric, count: socialConnections[item.id].subscriberCountHidden ? "Hidden" : socialConnections[item.id].count === undefined ? "Count unavailable" : socialCountFormat.format(socialConnections[item.id].count!), progress: Math.min(100, Math.max(0, (socialConnections[item.id].count ?? 0) / socialMaximum * 100)), url: socialConnections[item.id].url }));
  const pageCount = Math.max(1, Math.ceil(socials.length / socialPageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleSocials = socials.slice(currentPage * socialPageSize, (currentPage + 1) * socialPageSize);
  return <section ref={stageRef} className={styles.stage} data-visitor={visitor} aria-label="Profile overview">
    <div className={styles.cards}>
      <ProfileGlassCard variant="custom" className={styles.hero} aria-labelledby="glass-hero-title">
        <div className={styles.heroOrbits} aria-hidden="true" />
        <div className={styles.heroCopy}><h1 id="glass-hero-title">Hello, {displayName}</h1></div>
        {quote && <p className={styles.heroMessage} data-bio="true">{quote}</p>}
        {character.src && <>{loadedCharacter !== character.src && failedCharacter !== character.src && <div className={styles.characterLoading}><ProfileLoadingIndicator label="Loading character…"/></div>}{failedCharacter === character.src && <span className={styles.characterLoading} role="status">Character unavailable</span>}<Image className={styles.character} data-hero-character="sharp" onLoad={()=>setLoadedCharacter(character.src!)} onError={()=>setFailedCharacter(character.src!)} src={character.src} alt={`${character.name} character artwork`} width={460} height={780} priority unoptimized /><div className={styles.characterBlur} aria-hidden="true"><Image className={styles.character} src={character.src} alt="" width={460} height={780} loading="eager" unoptimized /></div></>}
        <ProfileGlassCard className={styles.socialStrip} aria-label="Social profiles">
          <div className={styles.socialViewport}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={currentPage} className={styles.socialItems} initial={{ opacity: reducedMotion ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: reducedMotion ? 1 : 0 }} transition={{ duration: reducedMotion ? 0 : 0.22 }}>
                {visibleSocials.length ? visibleSocials.map(({ id, name, count, metric, progress, color, Icon, url }) => <div className={styles.socialItem} key={id} style={{ "--social-color": color } as CSSProperties}>
                  <strong data-count-unavailable={socialConnections[id].count===undefined&&!socialConnections[id].subscriberCountHidden} aria-label={count}><span aria-hidden="true" className={`${styles.socialValue} ${socialCountFont.className}`}>{socialConnections[id].count===undefined ? count : Array.from(count).map((character,index)=><span className={styles.countCharacter} key={index}>{character}</span>)}</span></strong>
                  <div className={styles.socialLabel}><span className={styles.socialLogo} title={name} data-provider={id}><Icon size={12} aria-hidden="true" /></span><span>{metric}</span>{socialConnections[id].countSource === "manual" && <ProfileStatusBadge>Manually added</ProfileStatusBadge>}</div>
                  <div className={styles.socialProgress} aria-label={socialConnections[id].count===undefined ? name+" count unavailable" : name+": "+socialConnections[id].count+" of 10,000"}><span style={{ width:progress+"%" }} /></div>
                  <div className={styles.socialAccount}><span title={socialConnections[id].username}>{socialConnections[id].username}</span><ProfileVerificationBadge example={socialConnections[id].verificationExample} verified={socialConnections[id].verified} />{url&&<a className={styles.socialAccountLink} href={url} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={"Open "+name+" profile"}><ArrowUpRight size={15} aria-hidden="true" /></a>}</div>
                </div>) : visitor ? <ProfileVisitorEmpty title="Social profiles" message="No social profiles added." icon={<UsersThree size={24} />} /> : <ProfileEmptyContent title="Social profiles" action="Add socials" onAction={() => onAdd("public-profile:connections")} />}
              </motion.div>
            </AnimatePresence>
          </div>
          {socials.length > socialPageSize && <button type="button" className={styles.nextSocials} aria-label="Show next connected socials" onClick={() => setPage((currentPage + 1) % pageCount)}><ArrowRight size={15} aria-hidden="true" /></button>}
          <span className={styles.srOnly} role="status">Social page {currentPage + 1} of {pageCount}</span>
        </ProfileGlassCard>
      </ProfileGlassCard>
      <div className={styles.musicRow}><ProfileWebsiteLevel progress={progress} /><ProfileSpotifyCard active={active} spotify={empty ? "" : spotify} visitor={visitor} onAdd={() => onAdd("public-profile:music")} /></div>
      <div className={styles.activityRow}>
        {statsPanel ?? (visitor && !records.length ? <ProfileGlassCard><ProfileVisitorEmpty title="Stats" message="No games added." icon={<ChartBar size={28} />} /></ProfileGlassCard> : <ProfileStoryStats records={records} variant="overview" onAdd={() => onAdd("favourites")} />)}
        {activityPanel ?? (visitor && !records.length ? <ProfileGlassCard><ProfileVisitorEmpty title="Game activities" message="No games added." icon={<GameController size={28} />} /></ProfileGlassCard> : <ProfileGameActivityCard records={records} onAdd={() => onAdd("favourites")} />)}
      </div>
    </div>
  </section>;
}



