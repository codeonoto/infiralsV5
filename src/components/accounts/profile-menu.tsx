"use client";

import { MemberAvatar } from "./member-avatar";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { ArrowUpRightIcon, ShoppingCartIcon, SignOutIcon } from "@phosphor-icons/react";
import { useNavbarPanelTone } from "./use-navbar-panel-tone";
import { createClient } from "@/lib/supabase/client";
import styles from "@/components/account/profile-design/profile-social-rail.module.css";
import "../desktop-navigation.css";

export function ProfileMenu({ displayName, avatar = "", xpFill = 0, decorative = false, navbar = false, onMyProfile, onBeforeSignOut }: { displayName: string; avatar?: string; xpFill?: number; decorative?: boolean; navbar?: boolean; onMyProfile?: () => void; onBeforeSignOut?: () => boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useNavbarPanelTone(open, navbar);
  const [cartOpen, setCartOpen] = useState(false);
  const [theme, setTheme] = useState<CSSProperties>({});
  const arc = Math.max(0, Math.min(100, xpFill)) * .75;
  const angle = 135 + arc * 3.6;
  const radians = angle * Math.PI / 180;
  const contents = <><MemberAvatar className={styles.ownerPhoto} username={displayName} avatar={avatar} size={51} /><svg className={`${styles.xpRing} profile-menu-xp-ring`} viewBox="0 0 64 64" aria-hidden="true"><circle className={styles.xpTrack} cx="32" cy="32" r="28" pathLength="100" strokeDasharray="75 100" transform="rotate(135 32 32)" />{arc > 0 && <circle className={styles.xpArc} cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${arc} 100`} transform="rotate(135 32 32)" />}<image className={styles.xpRocket} href="/assets/profile-design/xp-rocket.png" x="-14" y="-14" width="28" height="28" transform={`translate(${32 + 28 * Math.cos(radians)} ${32 + 28 * Math.sin(radians)}) rotate(${angle + 135})`} /></svg><span className={`${styles.levelBadge} profile-menu-level-badge`}>Soon</span></>;
  if (decorative) return <span className={`${styles.ownerAvatar} profile-menu-avatar`}>{contents}</span>;
  return <Popover.Root open={open} onOpenChange={next => {
    if (next && trigger.current) {
      const computed = getComputedStyle(trigger.current);
      setTheme(Object.fromEntries(["--profile-glass-background", "--profile-text-color", "--profile-glass-border"].map(key => [key, computed.getPropertyValue(key)])) as CSSProperties);
    }
    setOpen(next);
    if (!next) setCartOpen(false);
  }}><Popover.Trigger ref={trigger} className={`${styles.ownerAvatar} profile-menu-avatar`} aria-label="Open profile menu. Website XP coming soon" title={displayName}>{contents}</Popover.Trigger><Popover.Portal><Popover.Content ref={panel} style={theme} data-navbar={navbar || undefined} className="desktop-dropdown profile-account-dropdown" align="end" sideOffset={22} collisionPadding={16} aria-label="Your profile">
    <p className="desktop-dropdown-heading">Your profile</p>
    <Popover.Close asChild>{onMyProfile ? <button type="button" className="desktop-dropdown-link" onClick={onMyProfile}><span>My Profile</span><ArrowUpRightIcon size={20} aria-hidden="true" /></button> : <Link href="/account/profile/edit" className="desktop-dropdown-link"><span>My Profile</span><ArrowUpRightIcon size={20} aria-hidden="true" /></Link>}</Popover.Close>
    {navbar && <><button type="button" className="desktop-dropdown-link" aria-expanded={cartOpen} onClick={() => setCartOpen(value => !value)}><span>Cart</span><ShoppingCartIcon size={20} aria-hidden="true" /></button>{cartOpen && <div className="profile-menu-cart"><p>The INFIRALS Store is coming soon.</p><Popover.Close asChild><Link href="/store">Visit Store</Link></Popover.Close></div>}</>}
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
    {navbar && ["dark", "white"].map(skin => <div key={skin} className="desktop-dropdown-tone" data-skin={skin} aria-hidden="true" inert><p className="desktop-dropdown-heading">Your profile</p><span className="desktop-dropdown-link"><span>My Profile</span><ArrowUpRightIcon size={20}/></span><span className="desktop-dropdown-link"><span>Cart</span><ShoppingCartIcon size={20}/></span>{cartOpen && <div className="profile-menu-cart"><p>The INFIRALS Store is coming soon.</p><span>Visit Store</span></div>}<span className="desktop-dropdown-link"><span>{busy ? "Signing out…" : "Sign out"}</span><SignOutIcon size={20}/></span>{error && <p>{error}</p>}</div>)}
  </Popover.Content></Popover.Portal></Popover.Root>;
}

