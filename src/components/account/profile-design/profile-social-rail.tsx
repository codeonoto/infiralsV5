"use client";

import { MemberAvatar } from "@/components/accounts/member-avatar";
import { ProfileMenu } from "@/components/accounts/profile-menu";
import { Popover, Dialog, DropdownMenu } from "radix-ui";
import { useEffect, useState } from "react";
import Link from "next/link";
import { profileFetch } from "@/lib/member-profile/client";
import { useProfileRuntime } from "./profile-runtime";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { profileToast } from "./profile-toast";
import { ProfileAddFriendDialog } from "./profile-add-friend-dialog";
import { friendAction } from "./profile-friend-model";
import type { SocialDirectory } from "./profile-socials";
import { ArrowUpRight, DotsThreeVertical, Trash, ShieldSlash, UserPlus, Users, WarningCircle, X } from "@phosphor-icons/react";
import { ProfileCardComponent } from "@/components/ui/profile-card-component";
import { ProfileActionButton } from "./profile-action-button";
import { ProfileUtilities } from "./profile-toolbar";
import styles from "./profile-social-rail.module.css";

export function ProfileSocialRail({ displayName, level, xpFill, avatar = "", friends = [], avatars = {}, pendingRequests = 0, directory, onDirectoryChange, onEditProfile, onSocials, onBeforeSignOut, onReviewStatus }: { displayName: string; level: number; xpFill: number; avatar?: string; friends?: string[]; avatars?: Record<string, string>; pendingRequests?: number; directory?: SocialDirectory; onDirectoryChange?: (next: SocialDirectory) => void; onEditProfile: () => void; onSocials: () => void; onBeforeSignOut?: () => boolean; onReviewStatus?: () => void }) {
  const runtime = useProfileRuntime();
  const [addOpen, setAddOpen] = useState(false);
  const [preview, setPreview] = useState<SocialDirectory | null>(null);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<string | null>(null);
  const [blocking, setBlocking] = useState(false);
  async function removeFriend(member: string) {
    try {
      if (preview) window.dispatchEvent(new CustomEvent("infirals:preview-remove", { detail: member }));
      else if (runtime) await runtime.friend(member, "remove");
      profileToast.success("Friend removed.");
    } catch (cause) { profileToast.error(cause instanceof Error ? cause.message : "Could not remove friend."); }
  }
  useEffect(() => {
    const update = (event: Event) => setPreview((event as CustomEvent<SocialDirectory | null>).detail);
    window.addEventListener("infirals:social-preview", update);
    window.dispatchEvent(new Event("infirals:request-social-preview"));
    return () => window.removeEventListener("infirals:social-preview", update);
  }, []);
  const ownerKey = runtime?.ownerKey;
  const isPreview = Boolean(preview);
  useEffect(() => {
    if (!ownerKey || isPreview) return;
    const controller = new AbortController();
    let running = false;
    async function refresh() {
      if (running || document.hidden) return;
      running = true;
      try {
        const value = await profileFetch<{ statuses: Record<string, string> }>("/presence", "POST", { active: true }, ownerKey, controller.signal);
        if (!controller.signal.aborted) setStatuses(value.statuses);
      } catch { if (!controller.signal.aborted) setStatuses({}); }
      finally { running = false; }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [ownerKey, isPreview]);
  const people = preview?.friends ?? friends;
  const photos = preview?.avatars ?? avatars;
  const groups = <div className={styles.group} aria-label="Friends"><button className={styles.railAction} aria-label={`Manage friends${pendingRequests ? `, ${pendingRequests} pending requests` : ""}`} onClick={onSocials}><Users size={20} aria-hidden="true" /><small>{people.length}</small></button>{people.map((friend, index) => {
    const status = preview ? index % 3 === 0 ? "Online" : "Offline" : statuses[friend] ?? "Status unavailable";
    return <Popover.Root key={friend}><Popover.Trigger className={styles.avatar} data-status={status} aria-label={`Open ${friend} profile card. ${status}${preview ? " in preview" : ""}`}><MemberAvatar className={styles.friendPhoto} username={friend} avatar={photos[friend]} /></Popover.Trigger><Popover.Portal><Popover.Content className={`${styles.personPreview} ${styles.friendPreview}`} side="left" sideOffset={14} collisionPadding={16}>
      <div className={styles.previewHeading}><MemberAvatar className={styles.previewAvatar} username={friend} avatar={photos[friend]} size={60} /><Popover.Close aria-label="Close friend profile"><X size={17} aria-hidden="true" /></Popover.Close></div><strong className={styles.friendTag}>@{friend}</strong><p className={styles.friendStatus} data-status={status}>{status}{preview ? " · Preview" : ""}</p><div className={styles.previewActions}>{preview ? <button onClick={() => profileToast.info("This is a sample user. A real profile is not available in preview.")}>Visit profile<ArrowUpRight size={15} aria-hidden="true" /></button> : <Link href={`/u/${encodeURIComponent(friend)}`} prefetch={false}>Visit profile<ArrowUpRight size={15} aria-hidden="true" /></Link>}<DropdownMenu.Root><DropdownMenu.Trigger className={styles.friendMore} aria-label={`Actions for ${friend}`} disabled={blocking || Boolean(runtime?.busy)}><DotsThreeVertical size={18} weight="bold" aria-hidden="true" /></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className={styles.friendActionMenu} align="end" sideOffset={7} collisionPadding={12}><DropdownMenu.Item onSelect={() => void removeFriend(friend)}><Trash size={16} aria-hidden="true" />Remove</DropdownMenu.Item><DropdownMenu.Separator className={styles.menuDivider} /><DropdownMenu.Item className={styles.blockFriend} onSelect={() => setConfirm(friend)}><ShieldSlash size={16} aria-hidden="true" />Block</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div>
    </Popover.Content></Popover.Portal></Popover.Root>;
  })}</div>;
  async function dialogAction(member: string, action: "send" | "accept" | "decline" | "cancel") {
    try {
      if (runtime) await runtime.friend(member, action);
      else if (directory && onDirectoryChange) onDirectoryChange(friendAction(directory, member, action));
      else return false;
      profileToast.success(action === "send" ? "Friend request sent." : "Friend request updated.");
      return true;
    } catch (cause) { profileToast.error(cause instanceof Error ? cause.message : "Could not update friend request."); return false; }
  }
  return <>{addOpen && <ProfileAddFriendDialog directory={directory ?? { friends, avatars, requests: [], blocked: [], groups: [] }} username={displayName} preview={!runtime} ownerKey={runtime?.ownerKey} busy={Boolean(runtime?.busy)} onClose={() => setAddOpen(false)} onSend={member => dialogAction(member, "send")} onRequestAction={dialogAction} />}<Dialog.Root open={confirm !== null} onOpenChange={open => { if (!open && !blocking) setConfirm(null); }}><Dialog.Portal><ProfileDialogOverlay /><ProfileDialogContent className={styles.friendPreview}><div className={styles.previewHeading}><Dialog.Title>Block @{confirm}?</Dialog.Title><Dialog.Close disabled={blocking} aria-label="Close block confirmation"><X size={18} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>This removes them from your friends and clears pending requests. You can unblock them later.</Dialog.Description><div className={styles.previewActions}><Dialog.Close disabled={blocking}>Cancel</Dialog.Close><button className={styles.blockFriend} disabled={blocking || Boolean(runtime?.busy)} onClick={async () => {
    if (!confirm || blocking) return;
    setBlocking(true);
    try {
      if (preview) window.dispatchEvent(new CustomEvent("infirals:preview-block", { detail: confirm }));
      else if (runtime) await runtime.friend(confirm, "block");
      else return;
      setConfirm(null); profileToast.success("Member blocked.");
    } catch (cause) { profileToast.error(cause instanceof Error ? cause.message : "Could not block member."); }
    finally { setBlocking(false); }
  }}>{blocking ? "Blocking…" : "Block"}</button></div></ProfileDialogContent></Dialog.Portal></Dialog.Root><div className={styles.topbar} aria-label="Profile quick actions">{onReviewStatus && <ProfileActionButton aria-label="Show profile save status" title="Show profile save status" onClick={onReviewStatus}><WarningCircle size={18} aria-hidden="true" /></ProfileActionButton>}<span id="profile-preview-action" className={styles.previewAction} /><ProfileUtilities className={styles.topUtilities} /><ProfileMenu displayName={displayName} avatar={avatar} xpFill={xpFill} level={level} onMyProfile={onEditProfile} onBeforeSignOut={onBeforeSignOut} /></div><aside className={styles.rail} aria-label="Social quick actions"><ProfileCardComponent className={styles.socialPanel} cornerRadius={28} aria-label="Friends"><div className={styles.bottomGroups}>{groups}<button className={styles.addFriendRail} aria-label="Add friend" title="Add friend" onClick={() => setAddOpen(true)}><UserPlus size={20} aria-hidden="true" /></button></div></ProfileCardComponent></aside><button className={styles.mobileTrigger} aria-label="Open friends and groups" onClick={onSocials}><Users size={21} aria-hidden="true" /></button></>;
}










