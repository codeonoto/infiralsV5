"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowsIn, ArrowsOut } from "@phosphor-icons/react";
import { profileNavigationGroups } from "./profile-navigation-model";
import { BrandLogo } from "@/components/brand-logo";
import { ProfileCardComponent } from "@/components/ui/profile-card-component";
import styles from "./profile-sidebar.module.css";


export function ProfileSidebar({ activeNav, onNavigate, reduceEffects = false }: {
  activeNav: string;
  onNavigate: (id: string) => void;
  reduceEffects?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pointerOpened = useRef(false);

  useEffect(() => {
    if (!expanded) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !railRef.current?.contains(event.target)) setExpanded(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setExpanded(false);
      toggleRef.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  function select(action: () => void) { setExpanded(false); action(); toggleRef.current?.focus({ preventScroll: true }); }
  const label = (text: string) => <span className={styles.label} aria-hidden={!expanded}>{text}</span>;

  return <aside ref={railRef} className={styles.rail} aria-label="Player navigation" data-expanded={expanded} data-reduce-effects={reduceEffects} onMouseLeave={() => { if (pointerOpened.current) setExpanded(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}>
    <Link href="/" className={styles.brand} aria-label="INFIRALS home"><BrandLogo decorative /></Link>
    <div className={styles.cardSlot}>
      <ProfileCardComponent className={styles.compact} cornerRadius={28} aria-label={expanded ? "Expanded navigation" : "Compact navigation"}>
        <div className={styles.menuScroller} data-sidebar-scroll>
        {profileNavigationGroups.map((group, index) => <nav key={group.label} className={index ? styles.actions : undefined} aria-label={group.label}>{group.items.map(({ id, label: text, Icon }) => <button type="button" key={id} aria-label={text} title={expanded ? undefined : text} aria-current={activeNav === id ? "page" : undefined} onClick={() => select(() => onNavigate(id))}><Icon size={22} weight={activeNav === id ? "fill" : "regular"} aria-hidden="true" />{label(text)}</button>)}</nav>)}
        <div className={styles.walletDivider} aria-hidden="true" />
        <div className={styles.footer}>
          <Link href="/account" aria-label="Back to account" title={expanded ? undefined : "Back to account"}><ArrowLeft size={21} aria-hidden="true" />{label("Back to account")}</Link>
          <button ref={toggleRef} type="button" className={styles.toggle} aria-label={expanded ? "Compact navigation" : "Expand navigation"} aria-expanded={expanded} onPointerDown={() => { pointerOpened.current = true; }} onKeyDown={() => { pointerOpened.current = false; }} onClick={() => setExpanded(current => !current)}>{expanded ? <ArrowsIn size={20} aria-hidden="true" /> : <ArrowsOut size={20} aria-hidden="true" />}{label("Compact")}</button>
        </div>
        </div>
      </ProfileCardComponent>
    </div>
  </aside>;
}
