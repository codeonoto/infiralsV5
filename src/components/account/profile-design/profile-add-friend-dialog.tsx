"use client";

import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import Link from "next/link";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, MagnifyingGlass, UserPlus, Users, X } from "@phosphor-icons/react";
import { profileToast } from "./profile-toast";
import { profileFetch } from "@/lib/member-profile/client";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import type { SocialDirectory } from "./profile-socials";
import styles from "./profile-socials.module.css";

type Result = { users: { username: string; avatarURL?: string }[]; hasMore: boolean };
type RequestAction = "accept" | "decline" | "cancel";
type Props = { directory: SocialDirectory; preview: boolean; username: string; ownerKey?: string; busy: boolean; onClose: () => void; onSend: (username: string) => Promise<boolean>; onRequestAction: (username: string, action: RequestAction) => Promise<boolean> };
const sampleMembers = ["demo_alex", "demo_ava", "demo_dylan", "demo_elena", "demo_finn", "demo_lena", "demo_maya", "demo_noah", "demo_oliver", "demo_sam", "demo_theo", "demo_zara"];

export function ProfileAddFriendDialog({ directory, preview, username, ownerKey, busy, onClose, onSend, onRequestAction }: Props) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [sent, setSent] = useState<string[]>([]);
  const [searchRevision, setSearchRevision] = useState(0);
  const [sampleCandidates] = useState(() => [...new Set([...sampleMembers, ...directory.requests.map(request => request.username)])]);
  const [sending, setSending] = useState<string | null>(null);
  const [remote, setRemote] = useState<{ key: string; result?: Result; error?: string } | null>(null);
  const clean = query.trim().replace(/^@/, "").toLowerCase();
  const valid = /^[a-z0-9][a-z0-9_]{1,23}$/.test(clean);
  const key = `${clean}:${page}:${searchRevision}`;
  const locked = busy || sending !== null;
  useEffect(() => {
    if (preview || !valid) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await profileFetch<Result>("/member-search", "POST", { query: clean, page }, ownerKey, controller.signal);
        if (!controller.signal.aborted) setRemote({ key, result });
      } catch (cause) {
        if (!controller.signal.aborted) setRemote({ key, error: cause instanceof Error ? cause.message : "Search is unavailable. Please try again." });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [clean, page, key, valid, preview, ownerKey]);
  const matches = preview && valid ? sampleCandidates.filter(member => member !== username && !directory.friends.includes(member) && !directory.blocked.includes(member) && member.startsWith(clean)).sort() : [];
  const result = preview ? { users: matches.slice(page * 6, page * 6 + 6).map(username => ({ username, avatarURL: directory.avatars?.[username] })), hasMore: matches.length > (page + 1) * 6 } : remote?.key === key ? remote.result : undefined;
  const searchError = !preview && remote?.key === key ? remote.error : undefined;
  const loading = valid && !preview && !result && !searchError;
  async function send(member: string) {
    if (locked) return;
    setSending(member);
    try { if (await onSend(member)) setSent(current => [...current, member]); }
    finally { setSending(null); }
  }
  async function updateRequest(member: string, action: RequestAction) {
    if (locked) return;
    setSending(member);
    try {
      if (await onRequestAction(member, action)) {
        setSent(current => current.filter(value => value !== member));
        if (action === "accept") setSearchRevision(current => current + 1);
      }
    } finally { setSending(null); }
  }
  return <Dialog.Root open onOpenChange={open => { if (!open && !locked) onClose(); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={`${styles.dialog} ${styles.addFriendDialog}`} onEscapeKeyDown={event => { if (locked) event.preventDefault(); }}>
    <div className={styles.heading}><Dialog.Title>Add friends</Dialog.Title><Dialog.Close disabled={locked} aria-label="Close friend search"><X size={18} aria-hidden="true" /></Dialog.Close></div>
    <Dialog.Description>Search by INFIRALS username and send a friend request.{preview && " You are browsing sample users in preview."}</Dialog.Description>
    <label className={`${styles.search} ${styles.dialogSearch}`}><MagnifyingGlass size={19} aria-hidden="true" /><input aria-label="Search INFIRALS users" placeholder="Search username, e.g. demo" value={query} maxLength={25} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={event => { setQuery(event.target.value); setPage(0); }} />{query && <button aria-label="Clear user search" onClick={() => { setQuery(""); setPage(0); }}><X size={16} aria-hidden="true" /></button>}</label>
    <div className={styles.memberSearchSummary} role="status">{!clean ? "Find someone by username" : !valid ? "Enter at least 2 letters or numbers. Underscores are supported." : loading ? "Searching…" : searchError ? "Search unavailable" : `${result?.users.length ?? 0} ${result?.users.length === 1 ? "user" : "users"} on this page`}</div>
    <div className={styles.memberSearchResults} aria-label="Matching users" aria-busy={loading}>
      {valid && result?.users.length ? result.users.map(({ username: member, avatarURL }) => {
        const request = directory.requests.find(request => request.username === member);
        const status = directory.friends.includes(member) ? "Friends" : directory.blocked.includes(member) ? "Blocked" : request?.direction === "incoming" ? "Incoming request" : request || sent.includes(member) ? "Request sent" : null;
        return <div className={styles.memberSearchCard} key={member}>{preview ? <button className={styles.memberSearchVisit} aria-label={`Visit profile of ${member}`} title="Visit profile" onClick={() => profileToast.info("This is a sample user. A real profile is not available in preview.")}><ArrowUpRight size={16} aria-hidden="true" /></button> : <Link className={styles.memberSearchVisit} href={`/u/${encodeURIComponent(member)}`} prefetch={false} aria-label={`Visit profile of ${member}`} title="Visit profile"><ArrowUpRight size={16} aria-hidden="true" /></Link>}<MemberAvatar className={styles.requestAvatar} username={member} avatar={avatarURL} /><div className={styles.identity}><strong title={`@${member}`}>@{member}</strong><small>{status ?? "INFIRALS member"}</small></div><div className={styles.memberSearchControls}><button className={styles.memberSearchSend} disabled={locked || Boolean(status)} onClick={() => void send(member)}>{status ? <Check size={14} aria-hidden="true" /> : <UserPlus size={14} aria-hidden="true" />}{status ?? (sending === member ? "Sending…" : "Add friend")}</button><div className={styles.memberSearchRequestActions}>{request?.direction === "incoming" ? <><button className={styles.primary} disabled={locked} aria-label={`Accept request from ${member}`} onClick={() => void updateRequest(member, "accept")}>Accept</button><button disabled={locked} aria-label={`Decline request from ${member}`} onClick={() => void updateRequest(member, "decline")}>Decline</button></> : status === "Request sent" ? <button disabled={locked} aria-label={`Cancel request to ${member}`} onClick={() => void updateRequest(member, "cancel")}>Cancel</button> : null}</div></div></div>;
      }) : <div className={styles.memberSearchEmpty}>{loading ? <MagnifyingGlass size={30} weight="light" aria-hidden="true" /> : <Users size={34} weight="light" aria-hidden="true" />}<strong>{searchError ? "Could not load users" : loading ? "Looking for matching users" : valid ? "No matching users" : "Find your friends"}</strong><p>{searchError ?? (valid ? loading ? "Results will appear here shortly." : "Try a different username or a shorter search." : "Type at least 2 characters to see suggestions.")}</p></div>}
    </div>
    {valid && result && (result.users.length > 0 || page > 0) && <footer className={styles.pagination}><span>Page {page + 1}</span><button aria-label="Previous user results" disabled={page === 0 || locked} onClick={() => setPage(current => current - 1)}><ArrowLeft size={16} aria-hidden="true" /></button><button aria-label="Next user results" disabled={!result.hasMore || locked} onClick={() => setPage(current => current + 1)}><ArrowRight size={16} aria-hidden="true" /></button></footer>}
  </ProfileDialogContent></Dialog.Portal></Dialog.Root>;
}







