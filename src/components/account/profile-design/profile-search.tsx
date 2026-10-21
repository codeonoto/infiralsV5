"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, MagnifyingGlass, Users, X } from "@phosphor-icons/react";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileText } from "@/components/ui/profile-text";
import { profileFetch } from "@/lib/member-profile/client";
import styles from "./profile-search.module.css";

type SearchUser = { username: string; displayName: string; avatarURL: string };
type Results = { query: string; users: SearchUser[]; error: boolean };

export function ProfileSearch({ expanded = false }: { expanded?: boolean }) {
  const router = useRouter();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(expanded);
  const [active, setActive] = useState(-1);
  const [retry, setRetry] = useState(0);
  const [results, setResults] = useState<Results | null>(null);
  const visible = expanded || open;
  const search = query.trim();
  const current = results?.query === search ? results : null;
  const users = current?.users ?? [];

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void profileFetch<{ users: SearchUser[] }>(`/public-search?q=${encodeURIComponent(search)}`, "GET", undefined, undefined, controller.signal)
        .then(value => { if (!controller.signal.aborted) setResults({ query: search, users: value.users, error: false }); })
        .catch(() => { if (!controller.signal.aborted) setResults({ query: search, users: [], error: true }); });
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, visible, retry]);

  useEffect(() => {
    if (expanded || !open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setOpen(false); setActive(-1); }
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded, open]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); setActive(-1); }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setOpen(true);
      if (users.length) setActive(index => event.key === "ArrowDown" ? (index + 1) % users.length : (index <= 0 ? users.length : index) - 1);
    }
    if (event.key === "Enter" && visible && users.length) {
      event.preventDefault();
      router.push(`/u/${(users[active] ?? users[0]).username}`);
      setOpen(false); setActive(-1);
    }
  }

  return <div ref={root} className={`${styles.root} ${expanded ? styles.expanded : styles.compact}`} onBlur={event => {
    if (!expanded && !event.currentTarget.contains(event.relatedTarget as Node | null)) { setOpen(false); setActive(-1); }
  }}>
    <div className={styles.field}>
      <MagnifyingGlass size={20} aria-hidden="true" />
      <input ref={input} id={`${id}-input`} type="search" role="combobox" aria-label="Search profiles" autoComplete="off" spellCheck={false}
        aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? `${id}-results` : undefined}
        aria-activedescendant={visible && active >= 0 && users[active] ? `${id}-user-${active}` : undefined}
        placeholder="Search name or @username" maxLength={64} value={query} onFocus={() => setOpen(true)}
        onChange={event => { setQuery(event.target.value); setActive(-1); setOpen(true); }} onKeyDown={onKeyDown} />
      {query && <button type="button" className={styles.clear} aria-label="Clear profile search" onClick={() => { setQuery(""); setActive(-1); input.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
    </div>
    {visible && <ProfileGlassCard className={styles.results}>
      <div className={styles.heading}><Users size={16} aria-hidden="true" /><span>{search ? "Matching profiles" : "Profiles to explore"}</span></div>
      <div role="status" aria-live="polite" className={styles.message}>
        {!current ? "Searching profiles…" : current.error ? "Profiles could not be loaded." : !users.length ? (search ? "No profiles found. Try another name or username." : "No public profiles to show yet.") : null}
        {current?.error && <button type="button" onClick={() => { setResults(null); setRetry(value => value + 1); }}>Try again</button>}
      </div>
      <ul id={`${id}-results`} role="listbox" aria-label={search ? "Matching profiles" : "Suggested profiles"} aria-busy={!current}>
        {users.map((user, index) => <li key={user.username} role="presentation">
          <a id={`${id}-user-${index}`} role="option" aria-selected={active === index} href={`/u/${user.username}`} className={styles.result}
            onPointerMove={() => setActive(index)} onClick={() => { setOpen(false); setActive(-1); }}>
            <MemberAvatar className={styles.avatar} username={user.username} avatar={user.avatarURL} size={40} />
            <span className={styles.person}><strong><ProfileText>{user.displayName}</ProfileText></strong><span>@{user.username}</span></span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </li>)}
      </ul>
    </ProfileGlassCard>}
  </div>;
}
