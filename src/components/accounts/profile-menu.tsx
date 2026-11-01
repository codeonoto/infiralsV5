"use client";
import {notify} from "@/components/ui/site-toaster";

import { MemberAvatar } from "./member-avatar";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { ArrowUpRightIcon, ArticleIcon, GameControllerIcon, ShieldCheckIcon, ShoppingCartIcon, SignOutIcon } from "@phosphor-icons/react";
import { useNavbarPanelTone } from "./use-navbar-panel-tone";
import { createClient } from "@/lib/supabase/client";
import styles from "@/components/account/profile-design/profile-social-rail.module.css";
import "../desktop-navigation.css";

export function ProfileMenu({ displayName, avatar = "", xpFill = 0, level = 0, decorative = false, navbar = false, appearance, xpRocket = "/assets/profile-design/xp-rocket.png", panelStyle, onMyProfile, onBeforeSignOut }: { displayName: string; avatar?: string; xpFill?: number; level?:number; decorative?: boolean; navbar?: boolean; appearance?: "esports"|"admin"; xpRocket?: string; panelStyle?: CSSProperties; onMyProfile?: () => void; onBeforeSignOut?: () => boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [links,setLinks]=useState<{href:string;label:string;icon:string}[]>([]);
  useEffect(()=>{
    if(!open)return;
    const controller=new AbortController();
    void fetch('/account/workspaces',{cache:'no-store',signal:controller.signal}).then(async response=>response.ok?response.json():{links:[]}).then(body=>{if(!controller.signal.aborted)setLinks(Array.isArray(body.links)?body.links:[]);}).catch(()=>{if(!controller.signal.aborted)setLinks([]);});
    return()=>controller.abort();
  },[open]);
  const linkIcon=(icon:string)=>icon==='article'?<ArticleIcon size={20} aria-hidden="true"/>:icon==='esports'?<GameControllerIcon size={20} aria-hidden="true"/>:<ShieldCheckIcon size={20} aria-hidden="true"/>;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useNavbarPanelTone(open, navbar && !appearance);
  const [theme, setTheme] = useState<CSSProperties>({});
  const arc = Math.max(0, Math.min(100, xpFill)) * .75;
  const angle = 135 + arc * 3.6;
  const radians = angle * Math.PI / 180;
  const contents = <><MemberAvatar className={styles.ownerPhoto} username={displayName} avatar={avatar} size={51} /><svg className={`${styles.xpRing} profile-menu-xp-ring`} viewBox="0 0 64 64" aria-hidden="true"><circle className={styles.xpTrack} cx="32" cy="32" r="28" pathLength="100" strokeDasharray="75 100" transform="rotate(135 32 32)" />{arc > 0 && <circle className={styles.xpArc} cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${arc} 100`} transform="rotate(135 32 32)" />}<image className={styles.xpRocket} href={xpRocket} x="-14" y="-14" width="28" height="28" transform={`translate(${32 + 28 * Math.cos(radians)} ${32 + 28 * Math.sin(radians)}) rotate(${angle + 135})`} /></svg><span className={`${styles.levelBadge} profile-menu-level-badge`} data-level-tier={level < 10 ? 0 : level < 25 ? 1 : level < 50 ? 2 : level < 100 ? 3 : 4}>{level}</span></>;
  if (decorative) return <span className={`${styles.ownerAvatar} profile-menu-avatar`}>{contents}</span>;
  return <Popover.Root open={open} onOpenChange={next => {
    if(next)setLinks([]);
    if (next && trigger.current) {
      const computed = getComputedStyle(trigger.current);
      setTheme(Object.fromEntries(["--profile-glass-background", "--profile-text-color", "--profile-glass-border", "--es-accent", "--es-accent-soft", "--font-esports-ui"].map(key => [key, computed.getPropertyValue(key)])) as CSSProperties);
    }
    setOpen(next);
  }}><Popover.Trigger ref={trigger} className={`${styles.ownerAvatar} profile-menu-avatar`} aria-label={`Open profile menu. INFIRALS level ${level}`} title={displayName}>{contents}</Popover.Trigger><Popover.Portal><Popover.Content ref={panel} style={{ ...theme, ...panelStyle }} data-appearance={appearance} data-navbar={navbar || undefined} className="desktop-dropdown profile-account-dropdown" align="end" sideOffset={22} collisionPadding={16} aria-label="Your profile">
    <p className="desktop-dropdown-heading">Your profile</p>
    <Popover.Close asChild>{onMyProfile ? <button type="button" className="desktop-dropdown-link" onClick={onMyProfile}><span>My Profile</span><ArrowUpRightIcon size={20} aria-hidden="true" /></button> : <Link href="/account/profile/edit" className="desktop-dropdown-link"><span>My Profile</span><ArrowUpRightIcon size={20} aria-hidden="true" /></Link>}</Popover.Close>
    {links.map(link=><Popover.Close asChild key={link.href}><Link href={link.href} className="desktop-dropdown-link"><span>{link.label}</span>{linkIcon(link.icon)}</Link></Popover.Close>)}
    {navbar && <Popover.Close asChild><button type="button" className="desktop-dropdown-link" onClick={()=>notify.info("The INFIRALS Store is coming soon.")}><span>Cart</span><ShoppingCartIcon size={20} aria-hidden="true"/></button></Popover.Close>}
    <button type="button" className="desktop-dropdown-link" disabled={busy} onClick={async () => {
      if (onBeforeSignOut && !onBeforeSignOut()) return;
      setBusy(true); setError("");
      try {
        const { error } = await createClient().auth.signOut({ scope: "local" });
        if (error) throw error;
        setOpen(false); router.replace("/auth"); router.refresh();
      } catch { setError("Couldn’t sign out. Please try again."); }
      finally { setBusy(false); }
    }}><span>{busy ? "Signing out…" : "Sign out"}</span><SignOutIcon size={20} aria-hidden="true" /></button>
    {error && <p role="alert">{error}</p>}
    {navbar && !appearance && ["dark", "white"].map(skin => <div key={skin} className="desktop-dropdown-tone" data-skin={skin} aria-hidden="true" inert><p className="desktop-dropdown-heading">Your profile</p><span className="desktop-dropdown-link"><span>My Profile</span><ArrowUpRightIcon size={20}/></span>{links.map(link=><span key={link.href} className="desktop-dropdown-link"><span>{link.label}</span>{linkIcon(link.icon)}</span>)}<span className="desktop-dropdown-link"><span>Cart</span><ShoppingCartIcon size={20}/></span><span className="desktop-dropdown-link"><span>{busy ? "Signing out…" : "Sign out"}</span><SignOutIcon size={20}/></span>{error && <p>{error}</p>}</div>)}
  </Popover.Content></Popover.Portal></Popover.Root>;
}

