"use client";

import { useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { ProfileCardComponent } from "@/components/ui/profile-card-component";
import { profileNavigationGroups } from "./profile-navigation-model";
import styles from "./owner-dashboard.module.css";

export function ProfileMobileNavigation({ active, onNavigate }: { active: string; onNavigate: (id: string) => void }) {
  const [browsing, setBrowsing] = useState<{ active: string; page: number } | null>(null);
  const gesture = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const activeGroup = Math.max(0, profileNavigationGroups.findIndex(group => group.items.some(item => item.id === active)));
  const page = browsing?.active === active ? browsing.page : activeGroup;
  return <ProfileCardComponent className={styles.mobileNav} cornerRadius={28}>
    <nav className={styles.mobileNavInner} aria-label="Mobile profile navigation"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick.current = false;
        setDragOffset(0);
        gesture.current = { x: event.clientX, y: event.clientY, dragging: false };
      }}
      onPointerMove={event => {
        const start = gesture.current;
        if (!start) return;
        const delta = event.clientX - start.x;
        if (Math.abs(delta) > 10 && Math.abs(delta) > Math.abs(event.clientY - start.y)) {
          start.dragging = true;
          setDragging(true);
          setDragOffset((page === 0 && delta > 0) || (page === profileNavigationGroups.length - 1 && delta < 0) ? delta * 0.2 : delta);
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onPointerUp={event => {
        const start = gesture.current;
        gesture.current = null;
        setDragging(false);
        setDragOffset(0);
        if (!start?.dragging) return;
        suppressClick.current = true;
        const delta = event.clientX - start.x;
        if (Math.abs(delta) >= 28) setBrowsing({ active, page: Math.max(0, Math.min(profileNavigationGroups.length - 1, page + (delta < 0 ? 1 : -1))) });
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { gesture.current = null; setDragging(false); setDragOffset(0); }}
      onClickCapture={event => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      }}>
      <button className={styles.navArrow} aria-label="Previous navigation icons" disabled={page === 0} onClick={() => setBrowsing({ active, page: page - 1 })}><CaretLeft size={17} aria-hidden="true" /></button>
      <span className={styles.mobileDivider} aria-hidden="true" />
      <div className={styles.mobileNavViewport}><div className={styles.mobileNavTrack} data-dragging={dragging} style={{ transform: `translateX(calc(${-page * 100}% + ${dragOffset}px))` }}>{profileNavigationGroups.map((group, index) => <div key={group.label} className={styles.mobileNavItems} role="group" aria-label={group.label} aria-hidden={index !== page} inert={index !== page}>{group.items.map(({ id, label, mobileLabel, Icon }) => <button key={id} title={label} aria-label={"Mobile " + mobileLabel} aria-current={active === id ? "page" : undefined} onClick={() => { setBrowsing(null); onNavigate(id); }}><Icon size={21} weight={active === id ? "fill" : "regular"} aria-hidden="true" /><span>{mobileLabel}</span></button>)}</div>)}</div></div>
      <span className={styles.mobileDivider} aria-hidden="true" />
      <button className={styles.navArrow} aria-label="Next navigation icons" disabled={page === profileNavigationGroups.length - 1} onClick={() => setBrowsing({ active, page: page + 1 })}><CaretRight size={17} aria-hidden="true" /></button>
    </nav>
  </ProfileCardComponent>;
}
