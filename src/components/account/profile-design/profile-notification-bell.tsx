"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Popover } from "radix-ui";
import { Bell, Check, Checks, GearSix, UserPlus, X } from "@phosphor-icons/react";
import { useNavbarPanelTone } from "@/components/accounts/use-navbar-panel-tone";
import { NavbarMenuSurface } from "@/components/navigation/navbar-menu-surface";
import { profileFetch } from "@/lib/member-profile/client";
import { useProfileRuntime } from "./profile-runtime";
import { notificationBadgeTone, notificationCategory, notificationDisplay, notificationFilterLabels, type NotificationItem as Item } from "./profile-notification-model";
import styles from "./profile-overview.module.css";
import "./profile-notification-menu.css";

const filters = notificationFilterLabels;
type Filter = typeof filters[number];
const isRequest = (item: Item) => notificationCategory(item) === "requests";
type BadgeTone = ReturnType<typeof notificationBadgeTone>;
type BadgeState = { count: number; tone: BadgeTone };
const readStorageKey = (owner: string) => `infirals:notification-reads:v1:${owner}`;
const badgeEvent = "infirals:notification-unread";
function readIds(owner: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(readStorageKey(owner)) || "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
}

export function NotificationBadge({ count, tone = "mixed", decorative = false }: { count?: number; tone?: BadgeTone; decorative?: boolean }) {
  const [mirrored, setMirrored] = useState<BadgeState>({ count: 0, tone: "mixed" });
  useEffect(() => {
    if (!decorative) return;
    const update = (event: Event) => setMirrored((event as CustomEvent<BadgeState>).detail);
    window.addEventListener(badgeEvent, update);
    return () => window.removeEventListener(badgeEvent, update);
  }, [decorative]);
  const value = count ?? mirrored.count;
  return value > 0 ? <span className="notification-unread-badge" data-category={decorative ? mirrored.tone : tone} aria-hidden="true">{value > 99 ? "99+" : value}</span> : null;
}

export function ProfileNotificationBell({ navbar = false, appearance, panelStyle, preview = false }: {
  navbar?: boolean; appearance?: "esports" | "admin"; panelStyle?: CSSProperties; preview?: boolean;
}) {
  const runtime = useProfileRuntime();
  const runtimeOwnerKey = runtime?.ownerKey;
  const enabled = !preview && (navbar || Boolean(runtime));
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("View all");
  const [items, setItems] = useState<Item[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const [sessionRead, setSessionRead] = useState<string[]>([]);
  const [ownerKey, setOwnerKey] = useState(runtime?.ownerKey || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [requestBusy, setRequestBusy] = useState<string | null>(null);
  const actionLock = useRef(false);
  const [theme, setTheme] = useState<CSSProperties>({});
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useNavbarPanelTone(open, navbar && !appearance);
  const generation = useRef(0);
  const openRef = useRef(false);
  const refreshing = useRef(false);
  const loaded = useRef(false);
  const refreshedAt = useRef(0);
  const { unread } = notificationDisplay(items, read);
  // Freeze ordering and retention for this opening; read controls only dim rows.
  const { displayed } = notificationDisplay(items, sessionRead);
  const visible = displayed.filter(item => filter === "View all" || notificationCategory(item) === filter.toLowerCase());
  const badgeTone = notificationBadgeTone(unread);
  const categoryUnread = unread.filter(item => filter === "View all" || notificationCategory(item) === filter.toLowerCase());

  useEffect(() => {
    if (!enabled) return;
    window.dispatchEvent(new CustomEvent(badgeEvent, { detail: { count: unread.length, tone: badgeTone } }));
  }, [enabled, unread.length, badgeTone]);

  useEffect(() => {
    let disposed = false;
    
    if (!enabled) return;
    const refresh=()=>{ if(refreshing.current)return;refreshing.current=true;const current = ++generation.current; return void profileFetch<{ ownerKey: string; items: Item[] }>("/notifications", "GET", undefined, runtimeOwnerKey).then(result => {
      if (disposed || current !== generation.current) return;
      setOwnerKey(result.ownerKey);
      const saved = readIds(result.ownerKey);
      setRead(saved); if (!openRef.current || !loaded.current) setSessionRead(saved);
      setItems(result.items); loaded.current=true;refreshedAt.current=Date.now();setLoading(false); setError("");
      window.dispatchEvent(new Event("infirals:contacts-refresh"));
    }).catch(() => { if(current===generation.current){setLoading(false);if(openRef.current&&!loaded.current)setError("Notifications couldn’t be loaded. Please try again.");} }).finally(()=>{if(current===generation.current)refreshing.current=false;}); };
    const visibleRefresh = () => { if (!document.hidden) refresh(); };
    visibleRefresh(); const timer = window.setInterval(visibleRefresh,15000);
    window.addEventListener("focus",visibleRefresh);window.addEventListener("infirals:notifications-updated",refresh);
    return () => { disposed = true;refreshing.current=false;clearInterval(timer);window.removeEventListener("focus",visibleRefresh);window.removeEventListener("infirals:notifications-updated",refresh); };
  }, [enabled, runtimeOwnerKey]);

  useEffect(() => {
    if (!ownerKey) return;
    const sync = (event: StorageEvent) => { if (event.key === readStorageKey(ownerKey) || event.key === null) setRead(readIds(ownerKey)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [ownerKey]);

  function markRead(ids: string[]) {
    const next = [...new Set([...readIds(ownerKey), ...read, ...ids])];
    setRead(next);
    try { localStorage.setItem(readStorageKey(ownerKey), JSON.stringify(next)); } catch { /* Keep the current tab usable if browser storage is blocked. */ }
  }

  async function load() {
    if (!enabled) return;
    if(refreshing.current){setLoading(!loaded.current);return;}
    if(loaded.current&&Date.now()-refreshedAt.current<15000)return;
    refreshing.current=true;
    const current = ++generation.current;
    setLoading(!loaded.current); setError("");
    try {
      const result = await profileFetch<{ ownerKey: string; items: Item[] }>("/notifications", "GET", undefined, runtime?.ownerKey);
      if (current === generation.current) {
        const saved = readIds(result.ownerKey);
        setOwnerKey(result.ownerKey); setRead(saved); if (!openRef.current || !loaded.current) setSessionRead(saved); setItems(result.items);loaded.current=true;refreshedAt.current=Date.now();
      }
    } catch {
      if (current === generation.current && !loaded.current) setError("Notifications couldn’t be loaded. Please try again.");
    } finally {
      if (current === generation.current) {setLoading(false);refreshing.current=false;}
    }
  }

  async function handleRequest(item: Item, action: "accept" | "decline") {
    if (!item.requestUsername || actionLock.current) return;
    actionLock.current = true; setRequestBusy(item.id);
    try {
      if (runtime) await runtime.friend(item.requestUsername, action);
      else {
        const relation=await profileFetch<{state:string}>(`/public/${item.requestUsername}/relationship`);
        if(relation.state!=="incoming")throw new Error("This request is no longer pending.");
        await profileFetch(`/public/${item.requestUsername}/friend`, "POST", {action,requestKey:crypto.randomUUID()});
      }
      markRead([item.id]);
      setItems(current=>current.filter(value=>value.id!==item.id));
      window.dispatchEvent(new Event("infirals:notifications-updated"));
    } catch {
      setError("This request could not be updated. Refresh and try again.");
      window.dispatchEvent(new Event("infirals:notifications-updated"));
    } finally { actionLock.current=false;setRequestBusy(null); }
  }
  const content = (decorative = false) => <>
    <div className="notification-menu-heading">
      <h2>Your notifications</h2>
      <div className="notification-menu-actions">
        {decorative ? <><span><Checks size={18} /></span><span><GearSix size={18} /></span><span><X size={18} /></span></> : <>
          <button type="button" aria-label={`Mark ${filter === "View all" ? "all notifications" : filter.toLowerCase()} as read`} title="Mark this category as read" disabled={!categoryUnread.length || loading || !ownerKey} onClick={() => markRead(categoryUnread.map(item => item.id))}><Checks size={18} aria-hidden="true" /></button>
          {runtime && appearance !== "esports" ? (
            <button type="button" aria-label="Notification preferences" onClick={() => { runtime.navigate("notifications"); setOpen(false); }}>
              <GearSix size={18} aria-hidden="true" />
            </button>
          ) : (
            <Popover.Close asChild>
              <Link href="/account/profile/edit?section=notifications" aria-label={appearance === "esports" ? "Notification preferences (opens in a new tab)" : "Notification preferences"}
                target={appearance === "esports" ? "_blank" : undefined} rel={appearance === "esports" ? "noopener noreferrer" : undefined}>
                <GearSix size={18} aria-hidden="true" />
              </Link>
            </Popover.Close>
          )}
          <Popover.Close aria-label="Close notifications"><X size={18} aria-hidden="true" /></Popover.Close>
        </>}
      </div>
    </div>
    <div className="notification-menu-filters" role={decorative ? undefined : "group"} aria-label={decorative ? undefined : "Filter notifications"}>
      {filters.map(label => {
        const contents = <><i className="notification-filter-dot" data-category={label.toLowerCase()} aria-hidden="true" />{label}{label === "View all" && unread.length > 0 && <small className="notification-count" data-category={badgeTone}>{unread.length}</small>}</>;
        return decorative ? <span key={label} data-active={filter === label || undefined}>{contents}</span> : <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)}>{contents}</button>;
      })}
    </div>
    <div key={filter} className="notification-menu-scroll" onScroll={decorative ? undefined : event => {
      const top = event.currentTarget.scrollTop;
      panel.current?.querySelectorAll<HTMLElement>(".desktop-dropdown-tone .notification-menu-scroll").forEach(node => { node.scrollTop = top; });
    }}>
      {loading ? <div className="notification-menu-empty" role={decorative ? undefined : "status"}><Bell size={28} aria-hidden="true" /><strong>Loading notifications…</strong></div> : error ? <div className="notification-menu-empty"><Bell size={28} aria-hidden="true" /><p role={decorative ? undefined : "alert"}>{error}</p>{decorative ? <span className="notification-menu-retry">Retry</span> : <button type="button" className="notification-menu-retry" onClick={() => void load()}>Retry</button>}</div> : visible.length ? <ul className="notification-menu-list">{visible.map(item => {
        const request = isRequest(item);
        const details = <><span className="notification-menu-avatar" aria-hidden="true">{request ? <UserPlus size={20} /> : <GearSix size={20} />}</span><span className="notification-menu-copy"><strong>{item.title}</strong>{item.at && <time dateTime={item.at}>{new Date(item.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}</span></>;
        const wasRead = read.includes(item.id);
        return <li key={item.id} data-read={wasRead} data-category={notificationCategory(item)}>
          {decorative ? <span className="notification-menu-item">{details}</span> : runtime ? <button type="button" className="notification-menu-item" onClick={() => { runtime.navigate(item.section); setOpen(false); }}>{details}</button> : <Popover.Close asChild><Link href={`/account/profile/edit?section=${encodeURIComponent(item.section)}`} className="notification-menu-item">{details}</Link></Popover.Close>}
          {request && item.requestUsername && <div className="notification-request-actions">{decorative ? <><span>Accept</span><span>Reject</span></> : <><button disabled={Boolean(requestBusy)} onClick={() => void handleRequest(item,"accept")}>Accept</button><button disabled={Boolean(requestBusy)} onClick={() => void handleRequest(item,"decline")}>Reject</button></>}</div>}          {decorative ? <span className="notification-mark-read" data-read={wasRead}><Check size={16} /></span> : <button type="button" className="notification-mark-read" aria-label={wasRead ? `Read: ${item.title}` : `Mark as read: ${item.title}`} title={wasRead ? "Read" : "Mark as read"} disabled={wasRead || !ownerKey} data-read={wasRead} onClick={() => markRead([item.id])}><Check size={16} aria-hidden="true" /></button>}
        </li>;
      })}</ul> : <div className="notification-menu-empty"><Bell size={28} aria-hidden="true" /><strong>{filter === "View all" ? "You’re all caught up" : filter === "Requests" ? "No friend requests" : filter === "Mentions" ? "No mentions yet" : "No system notifications"}</strong><p>{filter === "Requests" ? "Incoming friend requests will appear here." : filter === "Mentions" ? "Mentions will appear here when available." : "Your latest account activity will appear here."}</p></div>}
    </div>
  </>;

  return <Popover.Root open={open} onOpenChange={value => {
    openRef.current=value;
    if (value && trigger.current) {
      const computed = getComputedStyle(trigger.current);
      setTheme(Object.fromEntries(["--profile-glass-background", "--profile-text-color", "--profile-glass-border", "--font-profile-card", "--es-accent", "--es-accent-soft", "--font-esports-ui"].map(key => [key, computed.getPropertyValue(key)])) as CSSProperties);
      void load();
    }
    if(value)setSessionRead(readIds(ownerKey));
    setOpen(value);
  }}><Popover.Trigger ref={trigger} className={`${styles.utility} notification-bell-trigger`} aria-label="Open notifications" aria-description={`${unread.length} unread notifications`}><Bell size={21} aria-hidden="true" /><NotificationBadge count={unread.length} tone={badgeTone} /></Popover.Trigger><Popover.Portal><NavbarMenuSurface navbarMotion={navbar && !appearance} ref={panel} style={{ ...theme, ...panelStyle }} className="notification-menu" data-appearance={appearance} data-navbar={navbar || undefined} side="bottom" align="end" sideOffset={22} collisionPadding={12} aria-label="Notifications">
    {content()}
    {navbar && !appearance && ["dark", "white"].map(skin => <div key={skin} className="desktop-dropdown-tone notification-menu-tone" data-skin={skin} aria-hidden="true" inert>{content(true)}</div>)}
  </NavbarMenuSurface></Popover.Portal></Popover.Root>;
}



